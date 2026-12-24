export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "อนุญาตเฉพาะ POST" });
  }
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (origin) {
    try {
      const u = new URL(origin);
      if (u.host !== host && !u.hostname.endsWith(".vercel.app")) {
        return res.status(403).json({ error: "โดเมนไม่ได้รับอนุญาต" });
      }
    } catch {
      return res.status(403).json({ error: "Origin ไม่ถูกต้อง" });
    }
  }
  const body = typeof req.body === "string" ? JSON.parse(req.body) : (req.body || {});
  const key = String(body.apiKey || "").trim();
  const model = String(body.model || "openai/gpt-4o-mini").trim();
  const prompt = String(body.prompt || "").trim();
  if (!/^sk-or-v1-[A-Za-z0-9_-]{20,}$/.test(key) || key.length > 300) {
    return res.status(400).json({ error: "รูปแบบ OpenRouter API Key ไม่ถูกต้อง" });
  }
  if (!/^[a-zA-Z0-9._:/-]{3,160}$/.test(model)) {
    return res.status(400).json({ error: "ชื่อโมเดลไม่ถูกต้อง" });
  }
  if (!prompt || prompt.length > 16000) {
    return res.status(400).json({ error: "กรุณาระบุคำสั่งไม่เกิน 16,000 ตัวอักษร" });
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120000);
  try {
    const upstream = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Authorization": `Bearer ${key}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://officeai-black.vercel.app",
        "X-Title": "OfficeAI"
      },
      body: JSON.stringify({
        model,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.4
      })
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return res.status(upstream.status >= 400 && upstream.status < 600 ? upstream.status : 502)
        .json({ error: data.error?.message || `OpenRouter ตอบกลับ HTTP ${upstream.status}` });
    }
    const answer = data.choices?.[0]?.message?.content;
    if (typeof answer !== "string" || !answer.trim()) {
      return res.status(502).json({ error: "โมเดลไม่ได้ส่งคำตอบกลับมา" });
    }
    return res.status(200).json({ ok: true, answer: answer.trim(), model });
  } catch (error) {
    return res.status(502).json({
      error: error.name === "AbortError" ? "การเรียก AI ใช้เวลานานเกินกำหนด" : "เชื่อมต่อ OpenRouter ไม่สำเร็จ"
    });
  } finally {
    clearTimeout(timer);
  }
}
