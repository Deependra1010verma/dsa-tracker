import { Suspense, useEffect, useState, type FormEvent } from "react";
import { AuthView } from "./components/AuthView";
import { api, ApiError, clearAuthToken, endReadSession } from "./utils/storageUtils";

import { setDraftScope } from "./utils/drafts";

type Session = {
  authenticated: boolean;
  draftScope?: string;
  isConfigured: boolean;
  demo: boolean;
  temporary: boolean;
};
export default function App() {
  const [Workspace, setWorkspace] = useState<typeof import("./Workspace").default>();
  const [session, setSession] = useState<Session | null>(null);
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    clearAuthToken();
    api<Session>("/api/auth/status")
      .then((data) => {
        if (current) { setDraftScope(data.draftScope ?? "",data.demo); setSession(data); }
      })
      .catch((error: unknown) => {
        if (current)
          setError(
            error instanceof ApiError && [412, 503].includes(error.status)
              ? error.message
              : "Could not reach the workspace. Check your connection and try again.",
          );
      });
    const expired = () => {
      window.dispatchEvent(new Event("learning-signout"));
      endReadSession();
      setSession((prev) => prev && { ...prev, authenticated: false });
      setError("Your session expired. Sign in again to continue.");
    };
    window.addEventListener("dsa-unauthorized", expired);
    return () => {
      current = false;
      window.removeEventListener("dsa-unauthorized", expired);
    };
  }, [attempt]);
  useEffect(() => {
    if (!session?.authenticated || Workspace) return;
    let active = true;
    import("./Workspace").then(module => {
      if (active) setWorkspace(() => module.default);
    }).catch(() => {
      if (active) setError("Could not open the workspace. Reload to retry.");
    });
    return () => { active = false; };
  }, [session?.authenticated, Workspace]);
  async function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !session) return;
    setBusy(true);
    setError("");
    try {
      const login = await api<{draftScope: string}>(session.demo ? "/api/auth/demo" : "/api/auth/login", {
        method: "POST",
        body: session.demo ? undefined : JSON.stringify(form),
      });
      window.dispatchEvent(new Event("learning-signout"));
      endReadSession();
      setDraftScope(login.draftScope,session.demo);
      setForm({ username: "", password: "" });
      setSession({ ...session, authenticated: true, draftScope: login.draftScope });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setBusy(false);
    }
  }
  async function logout() {
    try {
      await api("/api/auth/logout", { method: "POST" });
      setError("");
      window.dispatchEvent(new Event("learning-signout"));
      endReadSession();
      setSession((prev) => prev && { ...prev, authenticated: false });
    } catch {
      setError("Sign-out failed. Try signing out again.");
    }
  }
  const loading = (
    <main className="session-loading" role="status">
      Opening workspace…
    </main>
  );
  if (!session && !error) return loading;
  if (session?.authenticated && !Workspace) return error
    ? <main role="alert">{error} <button onClick={() => location.reload()}>Reload</button></main>
    : loading;
  if (session?.authenticated && Workspace)
    return (
      <Suspense fallback={loading}>
        {error && (
          <div role="alert" className="banner error">
            {error}
          </div>
        )}
        <Workspace onLogout={logout} temporary={session.temporary} demo={session.demo} draftScope={session.demo ? "" : session.draftScope ?? ""} />
      </Suspense>
    );
  return (
    <AuthView
      loginConfigured={Boolean(session?.isConfigured)}
      demo={Boolean(session?.demo)}
      unavailable={!session}
      busy={busy}
      loginForm={form}
      loginError={error}
      onLogin={login}
      onRetry={() => {
        setError("");
        setAttempt((v) => v + 1);
      }}
      onLoginFormChange={setForm}
    />
  );
}
