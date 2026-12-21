export default function Inventory() {
  return (
    <main
      style={{
        display: "grid",
        gap: 16,
        gridTemplateColumns: "repeat(auto-fit,minmax(min(100%,16rem),1fr))",
      }}
    >
      {["Parts", "Orders", "Returns"].map((name) => (
        <section key={name} style={{ minWidth: 0, overflowWrap: "anywhere" }}>
          <h2>{name}</h2>
          {"SKU".repeat(20)}
        </section>
      ))}
    </main>
  );
}
