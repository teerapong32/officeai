import http from "node:http";
import { spawn } from "node:child_process";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import { constants } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID, timingSafeEqual } from "node:crypto";

const ROOT = dirname(fileURLToPath(import.meta.url));
const PUBLIC = join(ROOT, "public");
const DATA = join(ROOT, ".data");
const HOST = "127.0.0.1";
const PORT = Number(process.env.PORT || 4173);
const SESSION = randomUUID();
const jobs = new Map();
const MAX_BODY = 64 * 1024;
const PROVIDERS = [
  { id: "codex", name: "ChatGPT / Codex", bin: "codex", args: ["--version"], hint: "ลงชื่อเข้าใช้ Codex CLI ด้วยบัญชี ChatGPT ของคุณเอง" },
  { id: "gemini", name: "Google Gemini CLI", bin: "gemini", args: ["--version"], hint: "ตรวจสอบการลงชื่อเข้าใช้ Gemini CLI บนเครื่อง" },
  { id: "antigravity", name: "Antigravity", bin: "agy", args: ["--version"], hint: "ยังไม่ยืนยัน CLI สาธารณะที่รองรับ — ใช้แอป Antigravity โดยตรง" },
  { id: "openrouter", name: "OpenRouter", bin: null, args: [], hint: "ยังไม่เชื่อมต่อ: ต้องตั้งค่า API แยกและอาจมีค่าใช้จ่าย จึงไม่เปิดใช้อัตโนมัติ" }
];

function safeEqual(a, b) {
  const aa = Buffer.from(String(a || ""));
  const bb = Buffer.from(String(b || ""));
  return aa.length === bb.length && timingSafeEqual(aa, bb);
}
function send(res, status, data, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Referrer-Policy": "no-referrer" });
  res.end(type.startsWith("application/json") ? JSON.stringify(data) : data);
}
async function body(req) {
  let raw = "";
  for await (const chunk of req) {
    raw += chunk;
    if (raw.length > MAX_BODY) throw new Error("คำขอมีขนาดใหญ่เกินไป");
  }
  return raw ? JSON.parse(raw) : {};
}
function runVersion(bin, args) {
  return new Promise(resolve => {
    let settled = false;
    const done = value => { if (!settled) { settled = true; resolve(value); } };
    const child = spawn("sh", ["-lc", "command -v " + bin.replace(/[^a-zA-Z0-9_-]/g, "")], { cwd: ROOT, env: { PATH: process.env.PATH || "" }, stdio: ["ignore", "pipe", "ignore"], timeout: 2500 });
    let path = "";
    child.stdout.on("data", d => path += d.toString());
    child.on("close", code => {
      if (code !== 0 || !path.trim()) return done({ installed: false, version: null });
      const executable = path.trim().split("\n")[0];
      const probe = spawn(executable, args, { cwd: ROOT, env: { PATH: process.env.PATH || "", HOME: process.env.HOME || "" }, stdio: ["ignore", "pipe", "ignore"], timeout: 2500 });
      let output = "";
      probe.stdout.on("data", d => output += d.toString());
      probe.on("close", () => done({ installed: true, version: output.trim().slice(0, 100) || "ติดตั้งแล้ว", executable }));
      probe.on("error", () => done({ installed: true, version: "ติดตั้งแล้ว", executable }));
    });
    child.on("error", () => done({ installed: false, version: null }));
  });
}
async function providerStatus() {
  return Promise.all(PROVIDERS.map(async p => {
    if (!p.bin) return { ...p, status: "needs_setup", installed: false };
    const result = await runVersion(p.bin, p.args);
    return { ...p, ...result, status: result.installed ? "detected" : "offline" };
  }));
}
async function loadHistory() {
  try { return JSON.parse(await readFile(join(DATA, "history.json"), "utf8")); } catch { return []; }
}
async function saveHistory(items) {
  await mkdir(DATA, { recursive: true });
  await writeFile(join(DATA, "history.json"), JSON.stringify(items.slice(0, 100), null, 2), { mode: 0o600 });
}
const server = http.createServer(async (req, res) => {
  const origin = req.headers.origin;
  if (origin && !origin.startsWith("http://127.0.0.1:") && !origin.startsWith("http://localhost:")) return send(res, 403, { error: "origin ไม่ได้รับอนุญาต" });
  if (req.method === "OPTIONS") { res.writeHead(204, { "Access-Control-Allow-Origin": "http://127.0.0.1:4173", "Access-Control-Allow-Methods": "GET,POST", "Access-Control-Allow-Headers": "Content-Type,X-OfficeAI-Session" }); return res.end(); }
  const url = new URL(req.url, `http://${HOST}:${PORT}`);
  try {
    if (url.pathname.startsWith("/api/") && req.method === "POST" && !safeEqual(req.headers["x-officeai-session"], SESSION)) return send(res, 403, { error: "session ไม่ถูกต้อง กรุณารีเฟรชหน้า" });
    if (url.pathname === "/api/session") return send(res, 200, { session: SESSION });
    if (url.pathname === "/api/providers") return send(res, 200, { providers: await providerStatus() });
    if (url.pathname === "/api/history") return send(res, 200, { history: await loadHistory() });
    if (url.pathname === "/api/jobs" && req.method === "POST") {
      const input = await body(req);
      const prompt = String(input.prompt || "").trim();
      if (!prompt || prompt.length > 12000) return send(res, 400, { error: "กรุณาระบุงานไม่เกิน 12,000 ตัวอักษร" });
      const provider = String(input.provider || "");
      const available = (await providerStatus()).find(p => p.id === provider && p.installed);
      if (!available) return send(res, 409, { error: "ผู้ช่วยนี้ยังไม่พร้อมใช้งานบนเครื่อง ตรวจสอบสถานะการติดตั้งก่อน" });
      return send(res, 501, { error: "ตัวเชื่อมสำหรับสั่งงานจริงยังอยู่ระหว่างพัฒนา ไม่มีการส่งงานหรือเรียกเก็บค่าใช้จ่าย", provider });
    }
    if (url.pathname === "/api/jobs" && req.method === "GET") return send(res, 200, { jobs: [...jobs.values()] });
    if (url.pathname.startsWith("/api/")) return send(res, 404, { error: "ไม่พบ API" });
    const requested = url.pathname === "/" ? "index.html" : decodeURIComponent(url.pathname).replace(/^\/+/, "");
    const path = resolve(PUBLIC, requested);
    if (!path.startsWith(PUBLIC + "/")) return send(res, 403, "Forbidden", "text/plain");
    try { await access(path, constants.R_OK); } catch { return send(res, 404, "Not found", "text/plain"); }
    const ext = path.split(".").pop();
    const types = { html: "text/html; charset=utf-8", css: "text/css; charset=utf-8", js: "text/javascript; charset=utf-8", svg: "image/svg+xml" };
    send(res, 200, await readFile(path), types[ext] || "application/octet-stream");
  } catch (error) { send(res, 500, { error: error.message || "เกิดข้อผิดพลาด" }); }
});
server.listen(PORT, HOST, () => console.log(`OfficeAI running at http://${HOST}:${PORT}`));
