import { useEffect, useState } from "react";
type Loader = { load: (name: string) => Promise<unknown> };
function Panel({ name, load }: Loader & { name: string }) {
  const [value, set] = useState<number | "Loading" | "Failed">("Loading"),
    [tick, retry] = useState(0);
  useEffect(() => {
    let live = true;
    set("Loading");
    load(name).then(
      (v) => {
        if (live) set(typeof v === "number" && Number.isSafeInteger(v) && v >= 0 ? v : "Failed");
      },
      () => {
        if (live) set("Failed");
      },
    );
    return () => {
      live = false;
    };
  }, [tick, load, name]);
  return (
    <section>
      <h2>{name}</h2>
      <output>{value}</output>
      {value === "Failed" && <button onClick={() => retry((n) => n + 1)}>Retry {name}</button>}
    </section>
  );
}
export default function Dashboard(props: Loader) {
  return (
    <>
      {["Paid", "Pending"].map((n) => (
        <Panel key={n} name={n} {...props} />
      ))}
    </>
  );
}
