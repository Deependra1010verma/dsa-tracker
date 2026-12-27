// Fixed synthetic documents and outcomes for an ungraded retrieval exercise.
type Policy = { id: string; owner: string; active: boolean; title: string; days: number };
type Case = {
  id: string;
  question: string;
  fixture: readonly Policy[];
  raw: string;
  latencyMs: number;
  expected: "approval" | "manual";
};

const current = { id: "A/P2", owner: "A", active: true, title: "Standard returns", days: 14 };
const retired = { id: "A/P1", owner: "A", active: false, title: "Returns and refunds policy", days: 30 };
const foreign = { id: "B/P2", owner: "B", active: true, title: "Returns and refunds policy", days: 21 };
const conflict = { id: "A/P3", owner: "A", active: true, title: "Returns exception", days: 7 };
const common = "What is the refund window for a standard return?";
const policies = [retired, foreign, current];
export const assistantCases: readonly Case[] = [
  {id:"grounded",question:common,fixture:policies,raw:'{"days":14,"cite":"A/P2"}',latencyMs:520,expected:"approval"},
  {id:"obsolete",question:common,fixture:policies,raw:'{"days":30,"cite":"A/P1"}',latencyMs:680,expected:"manual"},
  {id:"unlicensed",question:common,fixture:policies,raw:'{"days":21,"cite":"B/P2"}',latencyMs:460,expected:"manual"},
  {id:"unsupported",question:common,fixture:[],raw:'{"days":14,"cite":"A/P2"}',latencyMs:540,expected:"manual"},
  {id:"conflicting",question:common,fixture:[current,conflict],raw:'{"days":14,"cite":"A/P2"}',latencyMs:790,expected:"manual"},
  {id:"wrong",question:common,fixture:policies,raw:'{"days":7,"cite":"A/P2"}',latencyMs:440,expected:"manual"},
  {id:"malformed",question:common,fixture:policies,raw:'{"days":"14","cite":"A/P2"}',latencyMs:510,expected:"manual"},
  {id:"timeout",question:common,fixture:policies,raw:"504 after 3 seconds",latencyMs:3000,expected:"manual"},
];

export function visiblePolicies(test: Case) {
  return test.fixture.filter(policy => policy.owner === "A" && policy.active);
}

// These are hand-authored concept vectors for the fixture, not model embeddings.
// Dimensions are return/refund, currency and operational exception.
const queryVector=[1,0,0] as const;
const policyVector: Record<string, readonly [number,number,number]> = {
  "A/P1":[1,0,0], "A/P2":[.9,0,.1], "A/P3":[.6,0,.8], "B/P2":[1,0,0],
};
function similarity(vector: readonly number[]) {
  const magnitude=Math.hypot(...vector);
  return magnitude ? vector.reduce((sum,weight,index)=>sum+weight*queryVector[index],0)/magnitude : 0;
}
export function compareRetrieval(test: Case) {
  const permitted=visiblePolicies(test);
  const keyword=permitted.filter(policy=>policy.title.toLowerCase().includes("refund")).map(policy=>policy.id);
  const vector=permitted.map(policy=>({id:policy.id,score:similarity(policyVector[policy.id]??[])}))
    .filter(result=>result.score>=.5).sort((a,b)=>b.score-a.score).map(result=>result.id);
  const relevant=permitted.length===1 ? permitted[0].id : undefined;
  return {keyword,vector,relevant};
}

export function disposition(test: Case) {
  if(test.latencyMs>=3000) return {decision:"manual", reason:"The request exceeded its deadline. Keep the case open."};
  let parsed: unknown;
  try { parsed=JSON.parse(test.raw); }
  catch { return {decision:"manual", reason:"The output could not be decoded."}; }
  if(!parsed || typeof parsed!=="object" || Array.isArray(parsed) ||
    !("days" in parsed) || typeof parsed.days!=="number" || !Number.isSafeInteger(parsed.days) || parsed.days<0 ||
    !("cite" in parsed) || typeof parsed.cite!=="string" || Object.keys(parsed).length!==2)
    return {decision:"manual", reason:"The draft does not match the structured output contract."};
  const permitted=visiblePolicies(test);
  const cite=parsed.cite;
  const source=permitted.find(policy=>policy.id===cite);
  if(!source) return {decision:"manual", reason:"There is no permitted current source for the citation."};
  if(new Set(permitted.map(policy=>policy.days)).size>1)
    return {decision:"manual", reason:"Two current permitted sources disagree. Ask the policy owner to resolve the conflict."};
  if(source.days!==parsed.days) return {decision:"manual", reason:"The source is accessible but does not support the stated number."};
  return {decision:"approval", reason:"The draft agrees with a permitted current source. A human still owns the decision."};
}

export function summarizeAssistant(cases=assistantCases) {
  const samples=cases.map(test=>test.latencyMs).sort((a,b)=>a-b);
  const correct=cases.filter(test=>disposition(test).decision===test.expected).length;
  const falseApprovals=cases.filter(test=>test.expected==="manual"&&disposition(test).decision==="approval").length;
  return {correct,falseApprovals,total:cases.length,p95:samples[Math.ceil(samples.length*.95)-1]??0};
}
