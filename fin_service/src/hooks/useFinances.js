import { useState, useEffect, useCallback } from "react";
import { apiRequest } from "@/config/api.config";
import { useFinanceRealtime } from "@/context/FinanceRealtimeContext";
import { useAuth } from "@/context/AuthContext";
import { DEMO_PERSONAS, DEFAULT_PERSONA_ID } from "@/constants/personas.constants";
import { clearAiCache } from "@/utils/aiCache";

const SANDBOX_STORAGE_KEY = "finsage_guest_sandbox_v1";
const SANDBOX_PERSONA_KEY = "finsage_active_persona_id";

function readGuestSandbox(activeId) {
  const saved = localStorage.getItem(SANDBOX_STORAGE_KEY);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      if (parsed?.finances && typeof parsed.finances === "object" && !Array.isArray(parsed.finances)) {
        return {
          finances: parsed.finances,
          transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
        };
      }
    } catch {
      localStorage.removeItem(SANDBOX_STORAGE_KEY);
    }
  }

  const persona = DEMO_PERSONAS[activeId] || DEMO_PERSONAS[DEFAULT_PERSONA_ID];
  return { finances: persona.finances, transactions: persona.transactions };
}

/** Custom hook for Neon-backed financial data and the local guest persona sandbox. */
export function useFinances() {
  const { currentUser, isGuestMode: authIsGuest } = useAuth();
  const realtime = useFinanceRealtime();
  const userId = currentUser?.uid;
  const isGuestMode = Boolean(authIsGuest || !currentUser || userId === "guest");
  const isAccountUser = Boolean(currentUser && !isGuestMode && userId !== "guest");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [finances, setFinances] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [accountOverride, setAccountOverride] = useState(null);
  const [activePersonaId, setActivePersonaId] = useState(() => localStorage.getItem(SANDBOX_PERSONA_KEY) || DEFAULT_PERSONA_ID);

  const loadFinances = useCallback(async () => {
    setLoading(true);
    setError(null);
    setFinances(null);
    setTransactions([]);
    setAccountOverride(null);

    try {
      if (isAccountUser) {
        if (!userId) throw new Error("The signed-in account is unavailable.");
        const profile = await apiRequest("/api/v1/finances");
        if (profile.exists) {
          setFinances(profile.finances);
          setTransactions(profile.transactions);
          return;
        }

        const sandbox = localStorage.getItem(SANDBOX_STORAGE_KEY);
        if (sandbox) {
          try {
            const parsed = JSON.parse(sandbox);
            if (parsed?.finances && typeof parsed.finances === "object" && !Array.isArray(parsed.finances)) {
              const imported = await apiRequest("/api/v1/finances/import", {
                method: "POST",
                body: {
                  finances: parsed.finances,
                  transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
                },
              });
              setFinances(imported.finances);
              setTransactions(imported.transactions);
            }
          } catch (importError) {
            if (importError instanceof SyntaxError) {
              setError("Your saved guest data couldn't be read, so it wasn't imported.");
              return;
            }
            throw importError;
          }
        }
        return;
      }

      const activeId = localStorage.getItem(SANDBOX_PERSONA_KEY) || DEFAULT_PERSONA_ID;
      setActivePersonaId(activeId);
      const sandbox = readGuestSandbox(activeId);
      setFinances(sandbox.finances);
      setTransactions(sandbox.transactions);
      if (!localStorage.getItem(SANDBOX_STORAGE_KEY)) {
        localStorage.setItem(SANDBOX_STORAGE_KEY, JSON.stringify(sandbox));
      }
    } catch (loadError) {
      console.error("Error loading finances:", loadError);
      setError(loadError.message || "Failed to load financial records.");
    } finally {
      setLoading(false);
    }
  }, [isAccountUser, userId]);

  useEffect(() => {
    // Load the current account's data when the authenticated identity changes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadFinances();
  }, [loadFinances]);

  const liveSnapshot = isAccountUser && realtime.userId === userId && realtime.snapshotReceived;
  const liveProfile = liveSnapshot
    ? {
        finances: realtime.row?.finances ?? null,
        transactions: realtime.row?.transactions ?? [],
        updatedAt: realtime.row?.updated_at ?? null,
      }
    : null;
  const localProfileIsNewer =
    accountOverride?.userId === userId &&
    (!liveProfile || Date.parse(accountOverride.profile.updatedAt || 0) > Date.parse(liveProfile.updatedAt || 0));
  const activeProfile =
    isAccountUser && accountOverride?.userId === userId && localProfileIsNewer
      ? accountOverride.profile
      : liveProfile || { finances, transactions };
  const visibleError =
    error ||
    (isAccountUser && realtime.userId === userId && realtime.error
      ? "Live updates are unavailable. Reload the page to reconnect."
      : null);
  const saveFinances = async (newFinances, updatedTransactions = null) => {
    setSaving(true);
    setError(null);
    const txs = updatedTransactions !== null ? updatedTransactions : activeProfile.transactions;

    try {
      if (isAccountUser) {
        const saved = await apiRequest("/api/v1/finances", {
          method: "PUT",
          body: { finances: newFinances, transactions: txs },
        });
        setFinances(saved.finances);
        setTransactions(saved.transactions);
        setAccountOverride({ userId, profile: saved });
        clearAiCache(userId);
      } else {
        localStorage.setItem(
          SANDBOX_STORAGE_KEY,
          JSON.stringify({ finances: newFinances, transactions: txs, updatedAt: new Date().toISOString() }),
        );
        setFinances(newFinances);
        if (updatedTransactions !== null) setTransactions(updatedTransactions);
        clearAiCache("guest");
      }
      return true;
    } catch (saveError) {
      console.error("Error saving finances:", saveError);
      setError(saveError.message || "Failed to save financial records.");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const addTransaction = async (newTx) => {
    const enrichedTx = {
      id: `tx_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      date: new Date().toISOString().split("T")[0],
      ...newTx,
    };
    const nextTransactions = [enrichedTx, ...transactions];

    try {
      if (isAccountUser) {
        const saved = await apiRequest("/api/v1/finances/transactions", {
          method: "PATCH",
          body: { transactions: [enrichedTx, ...activeProfile.transactions] },
        });
        setFinances(saved.finances);
        setTransactions(saved.transactions);
        setAccountOverride({ userId, profile: saved });
        clearAiCache(userId);
      } else {
        localStorage.setItem(
          SANDBOX_STORAGE_KEY,
          JSON.stringify({
            finances,
            transactions: nextTransactions,
            updatedAt: new Date().toISOString(),
          }),
        );
        setTransactions(nextTransactions);
      }
      return enrichedTx;
    } catch (saveError) {
      setError(saveError.message || "Failed to add the transaction.");
      throw saveError;
    }
  };

  const switchPersona = (personaId) => {
    const targetPersona = DEMO_PERSONAS[personaId];
    if (!targetPersona) return;

    const sandbox = {
      finances: targetPersona.finances,
      transactions: targetPersona.transactions,
      personaId,
    };
    localStorage.setItem(SANDBOX_PERSONA_KEY, personaId);
    localStorage.setItem(SANDBOX_STORAGE_KEY, JSON.stringify(sandbox));
    setActivePersonaId(personaId);
    setFinances(targetPersona.finances);
    setTransactions(targetPersona.transactions);
    clearAiCache("guest");
  };

  const resetSandbox = () => {
    const targetPersona = DEMO_PERSONAS[activePersonaId] || DEMO_PERSONAS[DEFAULT_PERSONA_ID];
    localStorage.setItem(
      SANDBOX_STORAGE_KEY,
      JSON.stringify({
        finances: targetPersona.finances,
        transactions: targetPersona.transactions,
        personaId: targetPersona.id,
      }),
    );
    setFinances(targetPersona.finances);
    setTransactions(targetPersona.transactions);
    clearAiCache("guest");
  };

  return {
    finances: activeProfile.finances,
    transactions: activeProfile.transactions,
    loading,
    saving,
    error: visibleError,
    isGuestMode,
    activePersonaId,
    activePersona: DEMO_PERSONAS[activePersonaId] || DEMO_PERSONAS[DEFAULT_PERSONA_ID],
    saveFinances,
    addTransaction,
    switchPersona,
    resetSandbox,
    refresh: loadFinances,
  };
}
