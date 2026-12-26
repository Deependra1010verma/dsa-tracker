export function generateStaticParams() {
  return ["tea", "bun", "rice"].map((sku) => ({ sku }));
}
export default async function Product({ params }) {
  const { sku } = await params;
  return (
    <>
      <h1>Product · {sku}</h1>
      <div id="root" data-sku={sku} />
    </>
  );
}
