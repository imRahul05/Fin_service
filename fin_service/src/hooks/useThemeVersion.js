import { useEffect, useState } from "react";

/**
 * Changes whenever the `dark` class on <html> flips. The theme provider sets
 * that class in an effect, after children have rendered, so chart colours read
 * from CSS variables during render would otherwise lag one theme behind.
 */
export function useThemeVersion() {
  const [version, setVersion] = useState(() =>
    typeof document === "undefined" ? "light" : document.documentElement.classList.contains("dark") ? "dark" : "light",
  );
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setVersion(root.classList.contains("dark") ? "dark" : "light");
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["class"] });
    sync();
    return () => observer.disconnect();
  }, []);
  return version;
}
