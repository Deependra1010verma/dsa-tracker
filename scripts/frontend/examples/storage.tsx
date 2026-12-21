import { useState } from "react";
const key = "lab-contact";
export default function Wizard() {
  const [name, set] = useState(() => sessionStorage.getItem(key) ?? ""),
    [review, show] = useState(false);
  return review ? (
    <>
      <p>Confirm {name}</p>
      <button onClick={() => show(false)}>Back</button>
      <button
        onClick={() => {
          sessionStorage.removeItem(key);
          set("");
          show(false);
        }}
      >
        Confirm
      </button>
    </>
  ) : (
    <>
      <label>
        Contact
        <input
          value={name}
          onChange={(e) => {
            set(e.target.value);
            sessionStorage.setItem(key, e.target.value);
          }}
        />
      </label>
      <button disabled={!name.trim()} onClick={() => show(true)}>
        Continue
      </button>
    </>
  );
}
