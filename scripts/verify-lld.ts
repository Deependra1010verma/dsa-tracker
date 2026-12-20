import {execFileSync} from "node:child_process";
import {mkdtempSync,writeFileSync,mkdirSync,rmSync} from "node:fs";
import {join} from "node:path";
import {tmpdir} from "node:os";
import {patterns} from "../src/api/learning/patterns";
import {patternExample} from "../src/api/theory/patternFeedback";
import {machineBriefs,machineFiles} from "../src/api/career/machineCases";

const root=mkdtempSync(join(tmpdir(),"lld-reference-"));
const binary=(name:string)=>process.env.JAVA_HOME?join(process.env.JAVA_HOME,"bin",name):name;
const sources:string[]=[],checks:string[]=[];
function stage(files:Record<string,string>,main:string){
 const pkg="fixture"+checks.length;
 mkdirSync(join(root,pkg));
 for(const [name,code] of Object.entries(files)){
  const path=join(root,pkg,name);
  writeFileSync(path,"package "+pkg+";\n"+code);
  sources.push(path);
 }
 checks.push(pkg+"."+main);
}
try{
 for(const {id} of patterns)stage({"Demo.java":patternExample(id).java},"Demo");
 for(const id of Object.keys(machineBriefs))stage(machineFiles(id),"Checks");
 execFileSync(binary("javac"),["--release","21","-encoding","UTF-8","-d",root,...sources],{timeout:30000});
 for(const name of checks)execFileSync(binary("java"),["-ea","-Xmx48m","-cp",root,name],{timeout:8000});
 console.log(patterns.length+" patterns and "+Object.keys(machineBriefs).length+" machine-coding references passed with assertions enabled");
}finally{rmSync(root,{recursive:true,force:true});}
