export default function Layout({ children }) {
  return (
    <html lang="en">
      <body>
        <header>Warehouse · Product desk</header>
        <main>{children}</main>
      </body>
    </html>
  );
}
