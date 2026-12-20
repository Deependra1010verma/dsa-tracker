// Author fixture only. All socket addresses are literal loopback and DNS failure is injected.
import assert from "node:assert/strict";
import {createServer,Agent,get} from "node:http";
import {once} from "node:events";
import test from "node:test";

test("Isolate resolver, listener, pool, ingress and upstream failures",{timeout:8000},async t=>{
  const host="127.0.0.1";
  const pool=new Agent({keepAlive:true,maxSockets:1});
  const observations=[];
  const held=Promise.withResolvers();
  const upstream=createServer((req,res)=>{
    observations.push(req.url);
    if(req.url==="/invalid") return req.socket.end("broken status line\r\n\r\n");
    if(req.url==="/stall") return;
    if(req.url==="/hold") return held.resolve(res);
    res.setHeader("Content-Type","application/json");
    res.end(JSON.stringify({ref:"A",cents:100}));
  });
  const listen=async server=>{
    server.listen(0,host);
    await once(server,"listening");
    t.after(()=>{server.closeAllConnections();server.close();});
    return server.address().port;
  };
  const port=await listen(upstream);
  const request=(target,path,agent=false,failLookup=false)=>new Promise((resolve,reject)=>{
    const req=get({host,port:target,path,agent,signal:AbortSignal.timeout(1500),
      ...(failLookup?{host:"receipt.invalid",lookup:(_name,_opts,done)=>done(Object.assign(new Error("Injected"),{code:"ENOTFOUND"}))}:{})},
      res=>{res.resume();res.on("end",()=>resolve(res.statusCode));});
    req.on("error",reject);
  });
  t.after(()=>pool.destroy());
  await assert.rejects(request(port,"/",false,true),{code:"ENOTFOUND"});
  assert.deepEqual(observations,[]);
  const first=request(port,"/hold",pool);
  const response=await held.promise;
  const second=request(port,"/receipt",pool);
  assert.equal(Object.values(pool.requests).flat().length,1);
  assert.deepEqual(observations,["/hold"]);
  response.end();
  assert.deepEqual(await Promise.all([first,second]),[200,200]);
  const gateway=createServer((req,res)=>{
    const finish=status=>{res.writeHead(status);res.end();};
    if(req.url==="/unready")return finish(503);
    const proxy=get({host,port,path:req.url,agent:false,signal:AbortSignal.timeout(300)},
      reply=>{reply.resume();reply.on("end",()=>finish(reply.statusCode));});
    proxy.on("error",err=>finish(err.code==="ABORT_ERR"?504:502));
  });
  const edge=await listen(gateway);
  for(const [path,status] of [["/invalid",502],["/unready",503],["/stall",504],["/receipt",200]])
    assert.equal(await request(edge,path),status);
  assert.ok(!observations.includes("/unready"));
  upstream.closeAllConnections();
  await new Promise(resolve=>upstream.close(resolve));
  await assert.rejects(request(port,"/"),{code:"ECONNREFUSED"});
});
