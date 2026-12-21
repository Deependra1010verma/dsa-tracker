import { useState } from "react";
const prices = { Tea: 125, Bun: 80 };
export default function Cart() {
  const [cart, set] = useState({ Tea: 0, Bun: 0 });
  function add(k: keyof typeof prices, n: number) {
    set((old) => ({ ...old, [k]: Math.max(0, old[k] + n) }));
  }
  const keys = Object.keys(prices) as (keyof typeof prices)[];
  return (
    <>
      {keys.map((k) => (
        <p key={k}>
          <button onClick={() => add(k, 1)}>Add {k}</button>
          {cart[k]}
          <button onClick={() => add(k, -1)}>Remove {k}</button>
        </p>
      ))}
      <output>{keys.reduce((sum, k) => sum + prices[k] * cart[k], 0)} cents</output>
    </>
  );
}
