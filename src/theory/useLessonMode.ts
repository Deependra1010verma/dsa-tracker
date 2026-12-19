import { useEffect, useState } from "react";
import { conceptRoute } from "./curriculumRoutes";
import { remember, inCourse, courseTopic } from "./continuation";

// Modes share canonical topic URLs. Reference detours never claim Continue.
export function useLessonMode<T extends string>(
  initial: T, studio: boolean, id: string, title: string,
) {
  const course = inCourse();
  const base = course ? courseTopic(id) : conceptRoute(id);
  const read = () => {
    const tail = location.hash.split("/")[3];
    if (tail === "overview") return (id.startsWith("java:") || id.startsWith("oop:") ? "visual" : "overview") as T;
    if (tail === "trace" && studio || tail === "transfer" || tail === "quick" || tail === "interview" ||
      (initial === "watch" && (tail === "watch" || tail === "explore"))) return tail as T;
    return initial;
  };
  const [mode, set] = useState<T>(read);
  useEffect(() => {
    const change = () => {
      const hash = location.hash;
      if (course !== inCourse()) return;
      if (hash.split("/")[2] && hash.split("/")[2] !== id || !(hash.startsWith("#theory/") || inCourse())) return;
      if (!hash.split("/")[2] && hash !== base.split("/").slice(0,2).join("/")) return;
      set(read());
      remember(hash.startsWith(base + "/") ? hash : base, title);
    };
    change();
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, [base, id, title, initial, studio, course]);
  const select = (next: T) => {
    const hash = base + (!course && next === initial && next !== "watch" ? "" : "/" + (next === "visual" ? "overview" : next))
      + (location.hash.endsWith("/reference") ? "/reference" : "");
    // A second click on the check tab returns from the delayed case to the first case.
    // The mode itself stays "transfer", so notify the mounted form via hashchange.
    if (course || next === "transfer" && location.hash.split("/")[4] === "delayed") {
      location.hash = hash;
      return;
    }
    history.replaceState(history.state, "", hash);
    remember(hash, title);
    set(next);
  };
  return [mode, select] as const;
}
