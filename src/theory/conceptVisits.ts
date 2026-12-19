import { useEffect } from "react";
import { localKey, readLocal, writeLocal } from "../utils/drafts";

type ConceptVisits = { recent: string; opened: string[]; titles?: Record<string,string> };
const key = () => localKey("theory-concept-visits");
export const readConceptVisits = () => readLocal<ConceptVisits>(key());

export function useConceptVisit(id: string, title: string) {
  useEffect(() => {
    const visits = readConceptVisits();
    const detour = location.hash.endsWith("/reference");
    if (visits?.recent === id && visits.titles?.[id]===title) return;
    const opened = visits?.opened ?? [];
    writeLocal(key(), { recent: detour && visits ? visits.recent : id, opened: [...opened.filter(value=>value!==id),id], titles:{...visits?.titles,[id]:title} });
  }, [id,title]);
}
