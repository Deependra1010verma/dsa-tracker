import { useEffect, useState } from "react";
// Deep links can open the public self-review prompt or the revision sheet without revealing an answer.
export function useLessonMode<T extends string>(
  initial: T,
  studio = false,
  canonicalPath?: string,
) {
  const read = () => {
    const tail = location.hash.split("/")[3];
    return (studio && (tail === "trace" || tail === "transfer")) ||
      tail === "quick" ||
      tail === "interview"
      ? (tail as T)
      : initial;
  };
  const [mode, set] = useState<T>(read);
  useEffect(() => {
    const change = () => set(read());
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, [initial, studio]);
  const select = (next: T) => {
    if (studio) {
      const base =
        canonicalPath ?? location.hash.split("/").slice(0, 3).join("/");
      history.replaceState(
        history.state,
        "",
        base +
          (["trace", "transfer", "quick", "interview"].includes(next)
            ? "/" + next
            : ""),
      );
    }
    set(next);
  };
  return [mode, select] as const;
}
