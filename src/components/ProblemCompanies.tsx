import { toDateKey } from "../utils/activityUtils";
import { Fragment, useState } from "react";
import { companyAssociations, companyReport, problemCompanies } from "../utils/problemCompanies";
import github from "../assets/company/github.svg";
export function CompanyMarks({ problem }: { problem: { platformUrl: string; tags: string[] } }) {
  const reports = companyAssociations(problem);
  if (!reports.length)
    return (
      <span
        className="company-unknown"
        aria-label="No company reported"
        title="No company reported"
      >
        —
      </span>
    );
  const names = reports.map((r) => r.name).join(", ");
  const marks = reports.slice(0, 3).map(({ name }) => ({ name, initials: name.slice(0, 2).toUpperCase() }));
  const overflow = reports.length > 3 ? "+" + (reports.length - 3) : "";
  return (
    <details className="company-marks">
      <summary
        title={names}
        aria-label={`${marks.map(mark => mark.initials).join(" ")} ${overflow} · Company reports: ${names}`}
      >
        {marks.map(({ name, initials }) => (
          <Fragment key={name}><span className="company-mark" aria-hidden="true">{initials}</span>{" "}</Fragment>
        ))}
        {overflow}
      </summary>
      <span className="company-tip" aria-hidden="true">{names}</span>
      <ul>
        {reports.map((r) => (
          <li key={r.name}>
            {r.name}
            {r.name.toLowerCase() === "github" && (
              <a className="company-mark" href="https://github.com/" target="_blank" rel="noreferrer" aria-label="Visit GitHub">
                <img src={github} alt="" />
              </a>
            )}
            {r.evidence.map(({ date, label, url }) => (
              <small key={JSON.stringify([date, label, url])}>
                {url ? <a href={url} target="_blank" rel="noreferrer">{label}</a> : label} · {date}
              </small>
            ))}
          </li>
        ))}
      </ul>
    </details>
  );
}
export function CompanyEditor({
  tags,
  save,
}: {
  tags: string[];
  save: (tags: string[]) => Promise<void>;
}) {
  const [name, setName] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function change(next: string[]) {
    setBusy(true);
    setError("");
    try {
      await save(next);
      setName("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save report");
    } finally {
      setBusy(false);
    }
  }
  const reports = problemCompanies(tags);
  return (
    <details className="company-editor">
      <summary>
        Company reports{reports.length ? " · " + reports.length : ""}
      </summary>
      {reports.map((r) => (
        <p key={r.tag}>
          {r.name} · {r.date}{" "}
          <button
            disabled={busy}
            onClick={() => void change(tags.filter((t) => t !== r.tag))}
          >
            Remove {r.name}
          </button>
        </p>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const tag = companyReport(
            name,
            toDateKey(new Date()),
          );
          if (
            !tag ||
            reports.some(
              (r) => r.name.toLowerCase() === name.trim().toLowerCase(),
            )
          ) {
            setError("Enter a distinct company name of up to 64 characters.");
            return;
          }
          void change([...tags, tag]);
        }}
      >
        <label>
          Company name
          <input
            value={name}
            maxLength={64}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <button disabled={busy || !name.trim()}>Add learner report</button>
      </form>
      <small>Saved as your dated, unverified interview report.</small>
      {error && <p role="alert">{error}</p>}
    </details>
  );
}
