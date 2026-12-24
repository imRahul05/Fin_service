import { useCallback, useEffect, useRef, useState } from "react";

const Recognition = typeof window !== "undefined" ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

/** Browser dictation (Web Speech API). `supported` is false where the browser lacks it. */
export function useSpeechInput(onText) {
  const [listening, setListening] = useState(false);
  const recognition = useRef(null);
  const callback = useRef(onText);

  useEffect(() => {
    callback.current = onText;
  }, [onText]);

  useEffect(
    () => () => {
      try {
        recognition.current?.abort();
      } catch {
        // already stopped
      }
    },
    [],
  );

  const toggle = useCallback(() => {
    if (!Recognition) return;
    if (recognition.current) {
      recognition.current.stop();
      return;
    }
    const r = new Recognition();
    r.lang = "en-IN";
    r.continuous = false;
    r.interimResults = false;
    r.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript;
      if (transcript) callback.current(transcript);
    };
    const end = () => {
      recognition.current = null;
      setListening(false);
    };
    r.onerror = end;
    r.onend = end;
    recognition.current = r;
    try {
      r.start();
      setListening(true);
    } catch {
      end();
    }
  }, []);

  return { supported: Boolean(Recognition), listening, toggle };
}
