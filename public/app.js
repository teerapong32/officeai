const $ = (s) => document.querySelector(s);
const state = { session: "", providers: [], history: [], tasks: [], activeView: "office" };
const agents = {
  writer: { name:"มะลิ", role:"นักเขียนและนักสร้างคอนเทนต์", emoji:"🐱", tasks:"เขียนเอกสาร อีเมล บทความ แคปชัน และวางแผนคอนเทนต์", provider:"codex" },
  dev: { name:"โค้ดดี้", role:"ผู้ช่วยนักพัฒนา", emoji:"🤖", tasks:"ช่วยเขียนโปรแกรม อธิบายโค้ด ตรวจข้อผิดพลาด และออกแบบระบบ", provider:"codex" },
  analyst: { name:"ฟูจิ", role:"นักวิเคราะห์ข้อมูล", emoji:"🦊", tasks:"สรุปข้อมูล วิเคราะห์ตาราง สร้างรายงาน และช่วยตัดสินใจ", provider:"gemini" }
};
async function api(path, options={}) {
  const headers = { ...(options.headers || {}) };
  if (options.method === "POST") { headers["Content-Type"]="application/json"; headers["X-OfficeAI-Session"]=state.session; }
  const response = await fetch(path, { ...options, headers });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "เกิดข้อผิดพลาด");
  return data;
}
function toast(message) { const el=$("#toast"); el.textContent=message; el.classList.add("show"); setTimeout(()=>el.classList.remove("show"),2800); }
function setView(view) {
  state.activeView=view;
  document.querySelectorAll(".view").forEach(v=>v.classList.toggle("hidden",v.id!==`view-${view}`));
  document.querySelectorAll(".nav").forEach(v=>v.classList.toggle("active",v.dataset.view===view));
  const titles={office:"สวัสดี ยินดีต้อนรับกลับมา 👋",team:"ทีมผู้ช่วย AI",tasks:"งานทั้งหมด",history:"ประวัติการทำงาน"};
  $("#page-title").textContent=titles[view]||titles.office;
  if(view==="team") renderProviders();
  if(view==="tasks") renderTasks();
  if(view==="history") renderHistory();
}
document.querySelectorAll("[data-view]").forEach(el=>el.addEventListener("click",()=>setView(el.dataset.view)));
document.querySelectorAll("[data-agent]").forEach(el=>el.addEventListener("click",()=>showAgent(el.dataset.agent)));
function showAgent(id) {
  const a=agents[id]; if(!a)return;
  const p=state.providers.find(x=>x.id===a.provider);
  $("#agent-detail").innerHTML=`<div style="font-size:38px;margin-top:12px">${a.emoji}</div><h2>${a.name}</h2><p style="color:#87948b;font-size:12px">${a.role}</p><p style="font-size:12px;line-height:1.8">${a.tasks}</p><div class="info-box">ตัวเชื่อมที่แนะนำ: ${p?.name||a.provider}<br>สถานะ: ${p?.installed?"พบโปรแกรมบนเครื่อง":"ยังไม่ยืนยันว่าพร้อมใช้งาน"}<br><br>OfficeAI จะไม่อ้างว่าผู้ช่วยกำลังทำงาน จนกว่าจะทดสอบการเชื่อมต่อจริงสำเร็จ</div><button class="primary" id="use-agent" style="margin-top:15px">เลือกผู้ช่วยนี้</button>`;
  $("#agent-dialog").showModal();
  $("#use-agent").addEventListener("click",()=>{ $("#provider").value=a.provider; $("#agent-dialog").close(); $("#prompt").focus(); });
}
$("#close-dialog").addEventListener("click",()=>$("#agent-dialog").close());
async function checkProviders() {
  $("#refresh-providers").textContent="กำลังตรวจสอบ…";
  try { const result=await api("/api/providers"); state.providers=result.providers; renderProviders(); updateAgentStatuses(); }
  catch(e){toast(e.message)}
  finally {$("#refresh-providers").textContent="↻ ตรวจสอบอีกครั้ง";}
}
function renderProviders() {
  const root=$("#provider-list"); if(!root)return;
  if(!state.providers.length){root.innerHTML='<div class="empty-state">กำลังตรวจสอบโปรแกรมบนเครื่อง…</div>';return}
  root.innerHTML=state.providers.map(p=>`<div class="provider-row"><div><b>${p.name}</b><small>${p.hint}${p.version?" · "+p.version:""}</small></div><span class="pill ${p.installed?"ok":""}">${p.status==="detected"?"พบโปรแกรม":p.status==="needs_setup"?"ต้องตั้งค่า":"ไม่พบโปรแกรม"}</span></div>`).join("");
}
function updateAgentStatuses() {
  const codex=state.providers.find(p=>p.id==="codex");
  $("#status-writer").textContent=codex?.installed?"พบ Codex CLI · ยังไม่ทดสอบงาน":"ยังไม่เชื่อมต่อ";
}
function renderTasks() {
  const root=$("#task-list");
  root.innerHTML=state.tasks.length?state.tasks.map(t=>`<div class="provider-row"><div><b>${escapeHtml(t.prompt.slice(0,90))}</b><small>${t.provider} · ${t.time}</small></div><span class="pill">${t.status}</span></div>`).join(""):'<div class="empty-state">ยังไม่มีงานที่ส่งให้ผู้ช่วย</div>';
}
function renderHistory() {
  $("#history-list").innerHTML=state.history.length?state.history.map(h=>`<div class="provider-row"><div><b>${escapeHtml(h.prompt||"งาน")}</b><small>${escapeHtml(h.time||"")}</small></div></div>`).join(""):'<div class="empty-state">ยังไม่มีประวัติ</div>';
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
$("#send-task").addEventListener("click",async()=>{
  const prompt=$("#prompt").value.trim(), provider=$("#provider").value;
  if(!prompt){toast("พิมพ์รายละเอียดงานก่อนนะ");return}
  const p=state.providers.find(x=>x.id===provider);
  if(!p?.installed){toast("ผู้ช่วยนี้ยังไม่พร้อมใช้งานบนเครื่อง — ดูสถานะในทีมผู้ช่วย AI");setView("team");return}
  try { await api("/api/jobs",{method:"POST",body:JSON.stringify({prompt,provider})}); }
  catch(e){toast(e.message)}
});
$("#refresh-providers").addEventListener("click",checkProviders);
$("#today").textContent=new Intl.DateTimeFormat("th-TH",{dateStyle:"long"}).format(new Date());
(async()=>{
  try { const s=await api("/api/session"); state.session=s.session; await checkProviders(); const h=await api("/api/history"); state.history=h.history||[]; }
  catch(e){toast("เชื่อมต่อ Local OfficeAI ไม่สำเร็จ: "+e.message)}
})();