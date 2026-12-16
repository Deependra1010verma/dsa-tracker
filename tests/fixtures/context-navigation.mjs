export async function destination(page, workspace, name) {
  await page.locator(".context-shell").waitFor();
  const destinations = page.getByRole("navigation", { name: workspace + " destinations" });
  const menu = page.getByRole("button", { name: "Open menu", exact: true });
  if (await menu.isVisible()) {
    const drawer = page.getByRole("dialog", { name: "Workspace navigation" });
    if (!(await drawer.isVisible())) await menu.click();
    if (!(await destinations.isVisible()))
      await drawer.getByRole("button", { name: workspace, exact: true }).click();
  } else {
    const expand = page.getByRole("button", { name: "Show sidebar", exact: true });
    if (await expand.isVisible()) await expand.click();
    if (!(await destinations.isVisible())) {
      await page.getByRole("navigation", { name: "Workspaces", exact: true })
        .getByRole("button", { name: workspace, exact: true }).click();
    }
  }
  await destinations.getByRole("button", { name, exact: typeof name === "string" }).click();
}
