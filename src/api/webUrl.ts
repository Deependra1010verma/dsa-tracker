export function safeWebUrl(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length > 4096) return;
  try {
    const url = new URL(value);
    if (
      ["https:", "http:"].includes(url.protocol) &&
      !url.username &&
      !url.password
    )
      return url.href;
  } catch {
    /* A relative or malformed URL cannot identify an external exercise. */
  }
}

// Lookup only. No provider request or write. Preserve Codeforces' case-sensitive path.
export function problemAddress(input: string) {
  if (input.length > 2048) return;
  try {
    const u = new URL(input);
    if (
      !["https:", "http:"].includes(u.protocol) ||
      u.username ||
      u.password ||
      u.port
    )
      return;
    const host = u.hostname.toLowerCase().replace(/^www\./, "");
    let path = u.pathname.replace(/\/+$/, "");
    if (host === "leetcode.com")
      path = path.match(/^\/problems\/[a-z0-9-]+(?=\/|$)/)?.[0] ?? "";
    return path.length > 1 ? host + path : undefined;
  } catch {
    return;
  }
}
