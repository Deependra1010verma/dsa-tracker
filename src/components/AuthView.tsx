import favicon from "../assets/favicon.svg";
import type { FormEvent } from "react";
import { ThemeSwitch } from "./ThemeSwitch";

type Props = {
  loginConfigured: boolean;
  demo: boolean;
  unavailable: boolean;
  busy: boolean;
  loginForm: { username: string; password: string };
  loginError: string;
  onLogin: (event: FormEvent<HTMLFormElement>) => void;
  onRetry: () => void;
  onLoginFormChange: (form: { username: string; password: string }) => void;
};

export function AuthView({
  loginConfigured,
  demo,
  unavailable,
  busy,
  loginForm,
  loginError,
  onLogin,
  onRetry,
  onLoginFormChange,
}: Props) {
  return (
    <main className="login-page">
      <header>
        <span className="wordmark">
          <img src={favicon} alt="" />
          CareerOS
        </span>
        <ThemeSwitch />
      </header>
      <div className="login-layout">
        <section className="login-intro">
          <p className="overline">Interview preparation</p>
          <h1>
            Your next lesson,{" "}
            <br />
            in focus.
          </h1>
          <p>
            Trace an engineering concept, practice an interview, and
            return when it’s time to revise.
          </p>
          <div aria-hidden="true" className="binary-diagram">
            {[[8], [4, 12], [2, 6, 10, 14]].map((row, i) => (
              <div key={i}>
                {row.map((n) => (
                  <span
                    key={n}
                    className={[8, 4, 6].includes(n) ? "visited" : ""}
                  >
                    {n}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </section>
        <section className="login-form-panel">
          <h2>{demo ? "Demo workspace" : "Sign in"}</h2>
          <p>
            {demo
              ? "Try sample problems, study notes, and scheduled reviews. Your changes last until the local server restarts."
              : "Continue to your private study workspace."}
          </p>
          <form className="auth-form" onSubmit={onLogin}>
            {!demo && (
              <>
                <label>
                  Username
                  <input
                    required
                    autoComplete="username"
                    value={loginForm.username}
                    onChange={(e) =>
                      onLoginFormChange({
                        ...loginForm,
                        username: e.target.value,
                      })
                    }
                  />
                </label>
                <label>
                  Password
                  <input
                    required
                    type="password"
                    autoComplete="current-password"
                    value={loginForm.password}
                    onChange={(e) =>
                      onLoginFormChange({
                        ...loginForm,
                        password: e.target.value,
                      })
                    }
                  />
                </label>
              </>
            )}
            {loginError && (
              <div role="alert" className="banner error">
                {loginError}
              </div>
            )}
            {!unavailable && !demo && !loginConfigured && (
              <p role="status">
                Set LOGIN_USERNAME and LOGIN_PASSWORD on the server to enable
                sign-in.
              </p>
            )}
            {unavailable ? (
              <button className="primary-btn" type="button" onClick={onRetry}>
                Retry connection
              </button>
            ) : (
              <button
                className="primary-btn"
                disabled={busy || (!demo && !loginConfigured)}
              >
                {busy ? "Opening…" : demo ? "Open Demo Workspace" : "Sign in →"}
              </button>
            )}
          </form>
        </section>
      </div>
    </main>
  );
}
