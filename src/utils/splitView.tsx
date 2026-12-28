import { createElement, useEffect, useState, type FunctionComponent, type ComponentProps } from "react";

// A newly suspended boundary can hold an already downloaded screen for ~300ms.
// Subscribe only while mounted. Share code, never props, requests or user state.
export function splitView<T extends FunctionComponent<any>>(load: () => Promise<{default: T}>) {
  type P = ComponentProps<T> & object;
  let cached: FunctionComponent<P> | undefined;
  let pending: Promise<void> | undefined;
  function preload() {
    if (!pending) pending = load().then(module => { cached = module.default; })
      .catch(error => { pending = undefined; throw error; });
    return pending;
  }
  function SplitView(props: P) {
    const [attempt, retry] = useState(0);
    const [View, show] = useState(() => cached);
    const [failed, fail] = useState(false);
    useEffect(() => {
      if (View) return;
      let active = true;
      preload().then(() => { if (active) show(() => cached); }, () => { if (active) fail(true); });
      return () => { active = false; };
    }, [attempt, View]);
    if (View) return createElement(View, props);
    if (failed) return <button onClick={() => {fail(false);retry(n => n + 1);}}>Couldn’t load this section. Retry</button>;
    return <span role="status">Opening…</span>;
  }
  return Object.assign(SplitView, { preload });
}

export function allowPreload() {
  const network = (navigator as Navigator & {connection?:{saveData:boolean;effectiveType:string}}).connection;
  return !(document.hidden || !navigator.onLine || network?.saveData || (network?.effectiveType && network.effectiveType!=="4g"));
}
