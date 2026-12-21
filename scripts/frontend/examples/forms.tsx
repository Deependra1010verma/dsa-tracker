import { useState } from "react";
export default function Amount() {
  const [message, set] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        set(new FormData(e.currentTarget).get("cents") + " cents accepted");
      }}
    >
      <label>
        Amount in cents
        <input
          name="cents"
          type="number"
          required
          min={1}
          max={5000}
          step={1}
          onChange={() => set("")}
        />
      </label>
      <button>Confirm</button>
      <output>{message}</output>
    </form>
  );
}
