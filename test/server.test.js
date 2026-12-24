import {test,before,after} from "node:test";
import assert from "node:assert/strict";
import {spawn} from "node:child_process";
import http from "node:http";
const port=43871,base="http://127.0.0.1:"+port;
let child,session="";
before(async()=>{
  child=spawn(process.execPath,["server.js"],{cwd:process.cwd(),env:{...process.env,PORT:String(port),OFFICEAI_ALLOWED_ORIGINS:"https://officeai.vercel.app"},stdio:["ignore","pipe","pipe"]});
  let ready=false;
  for(let i=0;i<60;i++){
    if(child.exitCode!==null)throw Error("OfficeAI server exited before starting");
    try{const r=await fetch(base+"/api/session");if(r.ok){const d=await r.json();session=d.session;ready=true;break}}catch{}
    await new Promise(r=>setTimeout(r,150));
  }
  assert.equal(ready,true,"server should start on loopback");
});
after(()=>{if(child&&!child.killed)child.kill("SIGTERM")});
test("session endpoint returns a per-process session token",async()=>{
  assert.ok(typeof session==="string"&&session.length>10);
});
test("host header is validated",async()=>{
  const status=await new Promise((resolve,reject)=>{const req=http.request({hostname:"127.0.0.1",port,path:"/api/session",headers:{Host:"attacker.example"}},res=>{res.resume();resolve(res.statusCode)});req.on("error",reject);req.end()});
  assert.equal(status,403);
});
test("POST without session token is rejected",async()=>{
  const r=await fetch(base+"/api/jobs",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt:"hello",provider:"codex"})});
  assert.equal(r.status,403);
});
test("unconfigured OpenRouter cannot execute jobs",async()=>{
  const r=await fetch(base+"/api/jobs",{method:"POST",headers:{"Content-Type":"application/json","X-OfficeAI-Session":session},body:JSON.stringify({prompt:"hello",provider:"openrouter"})});
  assert.equal(r.status,409);
});
test("API settings reveal only masked key state and reject invalid keys",async()=>{\n  const read=await fetch(base+"/api/settings");assert.equal(read.status,200);const data=await read.json();assert.equal(data.openrouter.configured,false);assert.equal(data.openrouter.masked,"");\n  const bad=await fetch(base+"/api/settings",{method:"POST",headers:{"Content-Type":"application/json","X-OfficeAI-Session":session},body:JSON.stringify({apiKey:"not-a-real-key",model:"openai/gpt-4o-mini"})});assert.equal(bad.status,400);\n});\n\ntest("provider inventory keeps unsupported connectors disabled",async()=>{
  const r=await fetch(base+"/api/providers");assert.equal(r.status,200);
  const {providers}=await r.json();
  assert.equal(providers.find(p=>p.id==="openrouter").status,"needs_setup");
  assert.equal(providers.find(p=>p.id==="antigravity").status,"needs_setup");
});

test("configured Vercel origin receives CORS preflight permission",async()=>{
  const r=await fetch(base+"/api/session",{method:"OPTIONS",headers:{Origin:"https://officeai.vercel.app","Access-Control-Request-Method":"GET","Access-Control-Request-Headers":"x-officeai-session","Access-Control-Request-Private-Network":"true"}});
  assert.equal(r.status,204);
  assert.equal(r.headers.get("access-control-allow-origin"),"https://officeai.vercel.app");
  assert.equal(r.headers.get("access-control-allow-private-network"),"true");
});
test("unlisted browser origins are rejected",async()=>{
  const r=await fetch(base+"/api/session",{headers:{Origin:"https://attacker.example"}});
  assert.equal(r.status,403);
});
