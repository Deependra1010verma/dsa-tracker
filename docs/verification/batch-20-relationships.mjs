// Emit only public relationship metadata. Run with node --import tsx.
import { edges, edition, nodes } from "../../src/api/knowledge/catalog.ts";
const quote = (value) => '"' + value.replaceAll('"', '""') + '"';
console.log(
  "edition,concept,subject,connection,other,other_subject,exercise,source,status",
);
for (const e of edges)
  console.log(
    [
      edition,
      e.from,
      nodes.get(e.from).subject,
      e.kind,
      e.to,
      nodes.get(e.to).subject,
      e.why,
      e.source,
      e.status,
    ]
      .map(quote)
      .join(","),
  );
