import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { RealtimeProvider, useLiveQuery } from "@neon/realtime-react";
import { apiRequest } from "@/config/api.config";
import { getRealtimeClient } from "@/config/neonRealtime";
import { useAuth } from "./AuthContext";

const FinanceRealtimeContext = createContext({
  userId: null,
  row: null,
  error: null,
  snapshotReceived: false,
});
const EMPTY_REALTIME = { userId: null, row: null, error: null, snapshotReceived: false };

function LiveFinanceRows({ query, onRows, onError }) {
  const refreshQuery = useCallback(() => apiRequest("/api/v1/finances/live", { method: "POST" }), []);
  const { data, status, error } = useLiveQuery(query, { refreshQuery });

  useEffect(() => {
    if (data !== undefined) onRows(data[0] ?? null);
  }, [data, onRows]);

  useEffect(() => {
    if (status === "error") onError(error);
  }, [status, error, onError]);

  return null;
}

function FinanceRealtimeForUser({ userId, client, children }) {
  const [sealed, setSealed] = useState(null);
  const [row, setRow] = useState(null);
  const [error, setError] = useState(null);
  const [snapshotReceived, setSnapshotReceived] = useState(false);
  const [stopped, setStopped] = useState(false);

  useEffect(() => {
    let active = true;
    apiRequest("/api/v1/finances/live", { method: "POST" }).then(
      (query) => {
        if (active) setSealed(query);
      },
      (requestError) => {
        if (active) setError(requestError);
      },
    );
    return () => {
      active = false;
    };
  }, [userId]);

  const onRows = useCallback((nextRow) => {
    setRow(nextRow);
    setSnapshotReceived(true);
  }, []);
  const onError = useCallback((liveError) => {
    setError(liveError || new Error("Live updates stopped."));
    setStopped(true);
  }, []);

  return (
    <RealtimeProvider client={client}>
      <FinanceRealtimeContext.Provider value={{ userId, row, error, snapshotReceived }}>
        {sealed && !stopped && (
          <LiveFinanceRows query={sealed} onRows={onRows} onError={onError} />
        )}
        {children}
      </FinanceRealtimeContext.Provider>
    </RealtimeProvider>
  );
}

export function FinanceRealtimeProvider({ children }) {
  const { currentUser, isGuestMode } = useAuth();
  const client = getRealtimeClient();
  const userId = currentUser && !isGuestMode && currentUser.uid !== "guest" ? currentUser.uid : null;

  if (!userId) return <FinanceRealtimeContext.Provider value={EMPTY_REALTIME}>{children}</FinanceRealtimeContext.Provider>;
  if (!client) {
    return (
      <FinanceRealtimeContext.Provider
        value={{ userId, row: null, error: new Error("VITE_NEON_REALTIME_URL is not configured."), snapshotReceived: false }}
      >
        {children}
      </FinanceRealtimeContext.Provider>
    );
  }

  return (
    <FinanceRealtimeForUser key={userId} userId={userId} client={client}>
      {children}
    </FinanceRealtimeForUser>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useFinanceRealtime() {
  return useContext(FinanceRealtimeContext);
}
