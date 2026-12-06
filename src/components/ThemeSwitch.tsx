import { useState } from "react";

function preference() {
  try {
    const saved = localStorage.getItem("dsa-theme");
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    /* Storage is optional. */
  }
  return window.matchMedia("(prefers-color-scheme: light)").matches
    ? "light"
    : "dark";
}
document.documentElement.dataset.theme = preference();

export function ThemeSwitch() {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme);
  return (
    <button
      className="theme-switch"
      title="Switch color theme"
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      onClick={() => {
        const next = theme === "dark" ? "light" : "dark";
        setTheme(next);
        document.documentElement.dataset.theme = next;
        try {
          localStorage.setItem("dsa-theme", next);
        } catch {
          /* Keep this session's selection. */
        }
      }}
    >
      {theme === "dark" ? "☼" : "◐"}
    </button>
  );
}
