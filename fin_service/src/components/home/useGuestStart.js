import { useState } from "react";
import { useNavigate } from "react-router";
import { useAuth } from "@/context/AuthContext";

/** Enters guest mode with the sample household, then opens the app. */
export function useGuestStart() {
  const { enterGuestMode } = useAuth();
  const navigate = useNavigate();
  const [starting, setStarting] = useState(false);
  async function start() {
    setStarting(true);
    try {
      await enterGuestMode();
      navigate("/dashboard");
    } finally {
      setStarting(false);
    }
  }
  return [starting, start];
}
