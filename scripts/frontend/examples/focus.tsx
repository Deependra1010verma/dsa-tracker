import { useRef } from "react";
export default function Menu() {
  const modal = useRef<HTMLDialogElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={trigger} onClick={() => modal.current?.showModal()}>
        Menu
      </button>
      <dialog ref={modal} aria-label="Navigation" onClose={() => trigger.current?.focus()}>
        <nav>
          <a href="#orders" onClick={() => modal.current?.close()}>
            Orders
          </a>
        </nav>
        <button onClick={() => modal.current?.close()}>Close</button>
      </dialog>
      <h2 id="orders">Orders</h2>
    </>
  );
}
