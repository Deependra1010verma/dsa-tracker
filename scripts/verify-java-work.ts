import {investigations} from "../src/theory/java/investigations";
import {execFileSync,spawnSync} from "node:child_process";
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {delimiter,join} from "node:path";
import {work} from "../src/api/learning/javaWork";
const cases:Record<string,string[]>=JSON.parse(readFileSync(new URL("./java-work-tests.json",import.meta.url),"utf8"));
const cwd=mkdtempSync(join(tmpdir(),"java-work-"));
try {
  const files=work.map(w=>{
    const name="Case_"+w.id;
    const body=cases[w.id].map(code=>"{"+code+"}").join("\n");
    writeFileSync(join(cwd,name+".java"),`import java.util.*;
import java.util.stream.*;
import java.util.concurrent.*;
import java.io.*;
class ${name} {
  static void check(boolean ok){if(!ok) throw new AssertionError();}
  ${w.solution}
  public static void main(String[] args) throws Exception { ${body} }
}`);
    return name+".java";
  });
  execFileSync("javac",["--release","21",...files],{cwd,timeout:30000});
  writeFileSync(join(cwd,"BadStore.java"),"import java.util.*; class BadStore { List<Number> n = new ArrayList<Integer>(); }");
  const negative=spawnSync("javac",["--release","21","-XDrawDiagnostics","BadStore.java"],{cwd,timeout:10000,encoding:"utf8"});
  if(negative.status!==1 || !negative.stderr.includes("compiler.err.prob.found.req")) throw Error(negative.stderr);
  for(const file of files) execFileSync("java",["-Xmx64m","-cp",".",file.slice(0,-5)],{cwd,timeout:10000});
  for(const {name,code} of Object.values(investigations)) {
    writeFileSync(join(cwd,name+".java"),code);
    const out=execFileSync("java",["-Xmx64m",name+".java"],{cwd,encoding:"utf8",timeout:15000});
    if(name==="ListenerLab") {
      const heap=readFileSync(join(cwd,"listeners.hprof"));
      if(!out.includes("hooks=32\nhooks=64") || !heap.subarray(0,18).toString().startsWith("JAVA PROFILE") ||
          !heap.includes("ListenerLab") || !heap.includes("listeners")) throw Error("Unexpected heap sample");
    } else if(!out.includes("ArrayIndexOutOfBoundsException") || out.split("pending=1").length!==3 ||
              !out.includes("FutureTask.get")) throw Error(out);
    console.log("Verified synthetic investigation",name);
  }
  // Supply a JUnit Platform classpath to verify the exact learner-facing Jupiter suite.
  const junit=process.env.JUNIT_CLASSPATH;
  if(junit) {
    const example=work.find(w=>w.id==="jupiter")!;
    writeFileSync(join(cwd,"BudgetTest.java"),`
import org.junit.jupiter.api.*;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import static org.junit.jupiter.api.Assertions.*;
import org.junit.platform.launcher.core.*;
import org.junit.platform.launcher.listeners.SummaryGeneratingListener;
import static org.junit.platform.engine.discovery.DiscoverySelectors.selectClass;
class BudgetTest {
  ${example.solution}
  ${example.junit}
  public static void main(String[] args) {
    var listener = new SummaryGeneratingListener();
    var request = LauncherDiscoveryRequestBuilder.request().selectors(selectClass(BudgetTest.class)).build();
    LauncherFactory.create().execute(request,listener);
    var summary=listener.getSummary();
    if(summary.getTestsSucceededCount()!=5 || summary.getTotalFailureCount()!=0) throw new AssertionError(summary.getFailures());
  }
}`);
    execFileSync("javac",["--release","21","-cp",junit,"BudgetTest.java"],{cwd,timeout:15000});
    execFileSync("java",["-Xmx64m","-cp","."+delimiter+junit,"BudgetTest"],{cwd,timeout:10000});
    console.log("JUnit Jupiter passed four parameterized invocations and one exception test");
  } else console.log("Set JUNIT_CLASSPATH with Jupiter and Platform Launcher to run the optional author-side JUnit engine check.");
  console.log(files.length,"Java 21 reference implementations passed",Object.values(cases).flat().length,"fixtures");
} finally {rmSync(cwd,{recursive:true,force:true});}
