import { useCallback, useRef, useState } from "react";
import { askFinancialQuestion } from "@/services/AIService";

export const MAX_QUESTION_LENGTH = 2000;

/**
 * A short conversation with the advisor: the turns so far, whether an answer
 * is on its way, the `partial` answer being written, and send / retry / clear. Answers that arrive after the chat
 * was cleared are dropped.
 */
export function useChat({ finances, userId }) {
  const [messages, setMessages] = useState([]);
  const [pending, setPending] = useState(false);
  const [partial, setPartial] = useState("");
  const seq = useRef(0);
  const session = useRef(0);

  const request = useCallback(
    async (question) => {
      const mine = session.current;
      seq.current += 1;
      const id = seq.current;
      setPending(true);
      try {
        const answer = await askFinancialQuestion(question, finances || {}, {
          userId,
          onText: (text) => {
            if (mine === session.current) setPartial(text);
          },
        });
        if (mine !== session.current) return;
        setMessages((list) => [
          ...list,
          { id: `a${id}`, role: "ai", text: answer || "I couldn't put an answer together. Try asking it another way." },
        ]);
      } catch (error) {
        if (mine !== session.current) return;
        setMessages((list) => [
          ...list,
          { id: `e${id}`, role: "error", question, text: error?.message || "Something went wrong. Please try again." },
        ]);
      } finally {
        if (mine === session.current) {
          setPending(false);
          setPartial("");
        }
      }
    },
    [finances, userId],
  );

  /** Sends a question; returns false when there was nothing to send. */
  const send = (raw) => {
    const question = String(raw || "").trim().slice(0, MAX_QUESTION_LENGTH);
    if (!question || pending) return false;
    seq.current += 1;
    const id = `u${seq.current}`;
    setMessages((list) => [...list.filter((m) => m.role !== "error"), { id, role: "user", text: question }]);
    request(question);
    return true;
  };

  const retry = (message) => {
    if (pending) return;
    setMessages((list) => list.filter((m) => m.id !== message.id));
    request(message.question);
  };

  const clear = () => {
    session.current += 1;
    setMessages([]);
    setPending(false);
    setPartial("");
  };

  return { messages, pending, partial, send, retry, clear };
}
