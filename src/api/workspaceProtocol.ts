// Bump this when the frontend and API require a new request or response contract.
export const workspaceApiVersion = "28";
export const workspaceVersionHeader = "x-careeros-workspace-version";
export const workspaceVersionMismatch =
  "The page and workspace API use different versions. Refresh the page. If this continues, stop and rerun npm run dev:workspace. Your local drafts stay available.";
export const workspaceApiUnavailable =
  "The workspace API is temporarily unavailable. Retry after it restarts. If it stays unavailable, check the Terminal running npm run dev:workspace.";
