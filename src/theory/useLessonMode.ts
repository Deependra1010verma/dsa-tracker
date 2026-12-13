import { useEffect, useState } from "react";
// Deep links can open the public self-review prompt or the revision sheet without revealing an answer.
export function useLessonMode<T extends string>(initial: T) {
  const read = () => {
    const tail = location.hash.split("/")[3];
    return tail === "quick" || tail === "interview" ? (tail as T) : initial;
  };
  const [mode, set] = useState<T>(read);
  useEffect(() => {
    const change = () => set(read());
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, [initial]);
  return [mode, set] as const;
}
