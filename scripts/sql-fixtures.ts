import {sqlFixture} from "../src/api/theory/sqlFixtures";
import {sqlCases} from "../src/api/learning/sql";
import {problems} from "../src/api/theory/sqlFeedback";
for(const row of sqlCases) {
  const p=problems[row.id];
  for(const [index,t] of sqlFixture(row.id).tests.entries())
    console.log([row.id+(index?"/edge":""),t.setup,p.sql,t.expected.join("\n")].map(x=>Buffer.from(x).toString("base64")).join("\t"));
}
