import { useEffect, type Dispatch, type SetStateAction } from "react";
import { api } from "../utils/storageUtils";

// Only merge availability. A late probe must never replace a draft or history.
export function useRuntimeCheck<T extends {ready:boolean; checking?:boolean}>(
  url:string, checking:boolean | undefined, update:Dispatch<SetStateAction<T | undefined>>,
) {
  useEffect(() => {
    if (!checking) return;
    const controller = new AbortController();
    const finish = (ready:boolean) => {
      if (!controller.signal.aborted)
        update(current => current?.checking ? {...current, checking:false, ready} : current);
    };
    api<{ready:boolean}>(url + "?view=readiness", {signal:controller.signal})
      .then(result => finish(result.ready), () => finish(false));
    return () => controller.abort();
  }, [url,checking,update]);
}
