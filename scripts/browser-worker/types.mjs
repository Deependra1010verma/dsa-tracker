import ts from "typescript";
import { resolve } from "node:path";

// Compiler resolution is confined to the virtual project and installed declarations.
export function diagnose(files) {
  const options = {
    noEmit: true,
    strict: true,
    skipLibCheck: true,
    allowJs: true,
    jsx: ts.JsxEmit.ReactJSX,
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    types: ["react", "react-dom"],
  };
  const root = "/opt/studio",
    virtual = new Map(Object.entries(files).map(([k, v]) => [root + "/" + k, v]));
  const path = (f) => resolve(root, f),
    allowed = (f) =>
      path(f).startsWith(root + "/node_modules/") && /(\.d\.([cm]?ts)|package\.json)$/.test(f);
  const host = ts.createCompilerHost(options);
  host.getCurrentDirectory = () => root;
  host.fileExists = (f) => virtual.has(path(f)) || (allowed(f) && ts.sys.fileExists(path(f)));
  host.readFile = (f) =>
    virtual.get(path(f)) ?? (allowed(f) ? ts.sys.readFile(path(f)) : undefined);
  host.directoryExists = (f) =>
    path(f) === root ||
    (path(f).startsWith(root + "/node_modules") && ts.sys.directoryExists(path(f)));
  host.getSourceFile = (f, target) => {
    const body = host.readFile(f);
    return body === undefined ? undefined : ts.createSourceFile(f, body, target);
  };
  const program = ts.createProgram(
    [...virtual.keys()].filter((f) => /\.[jt]sx?$/.test(f)),
    options,
    host,
  );
  return ts
    .getPreEmitDiagnostics(program)
    .slice(0, 6)
    .map((d) => {
      const pos = d.file?.getLineAndCharacterOfPosition(d.start || 0);
      return (
        (d.file?.fileName.split("/").pop() || "Solution.tsx") +
        ":" +
        ((pos?.line || 0) + 1) +
        ":" +
        ((pos?.character || 0) + 1) +
        " " +
        ts.flattenDiagnosticMessageText(d.messageText, " ").slice(0, 240)
      );
    })
    .join("\n");
}
