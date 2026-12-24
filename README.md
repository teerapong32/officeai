# OfficeAI

สำนักงาน AI ส่วนตัวบน Linux พร้อมห้องทำงานจำลอง Isometric และตัวละครผู้ช่วย AI สำหรับงานเอกสาร คอนเทนต์ วิเคราะห์ข้อมูล และพัฒนาโปรแกรม

## ความสามารถในรุ่น 0.2
- ออฟฟิศจิ๋วแบบ Isometric พร้อม pet 3 ตัว: มะลิ (นักเขียน), โค้ดดี้ (นักพัฒนา), ฟูจิ (นักวิเคราะห์)
- ส่งงานจริงผ่าน Codex CLI ที่เข้าสู่ระบบด้วย ChatGPT หรือ Gemini CLI ที่ตั้งค่า Google OAuth
- ตรวจสอบสถานะจาก CLI และรูปแบบการเข้าสู่ระบบก่อนเปิดปุ่มส่งงาน
- แสดงสถานะ queued / running / done / needs_setup / error / cancelled / offline
- คลิกตัวละครหรือรายการงานเพื่ออ่านคำตอบ คัดลอก และบันทึกเป็นไฟล์ข้อความ
- หยุด child process ของงานที่กำลังทำงานได้ และจำกัดเวลางาน 5 นาที
- โหมด Demo แยกชัดเจน ไม่เรียก AI และแสดงข้อความตัวอย่าง
- โหมดเริ่มต้นเป็นอ่านอย่างเดียว; Codex เท่านั้นที่เปิดเขียนไฟล์ได้ โดยต้องระบุโฟลเดอร์แบบเต็มและยืนยันทุกครั้ง\n- Gemini CLI ทำงานแบบ sandbox และ read-only ในรุ่นนี้ ไม่เปิดสิทธิ์เขียนไฟล์
- บันทึกประวัติไว้ใน `.data/history.json` ภายในเครื่อง

## เงื่อนไข AI และค่าใช้จ่าย
- **Codex**: ใช้ได้เมื่อ `codex login status` ยืนยันการเข้าสู่ระบบ ChatGPT ไม่ใช่ API Key
- **Gemini**: ใช้เฉพาะการตั้งค่า Google OAuth ส่วนบุคคลใน Gemini CLI
- **Antigravity**: แสดงเป็นยังไม่รองรับจนกว่าจะมี CLI/API ทางการที่ยืนยันได้
- **OpenRouter**: ปิดไว้โดยตั้งใจ เพราะเป็น API แยกและอาจมีค่าใช้จ่าย
- OfficeAI ลบตัวแปร API key ที่เกี่ยวข้องออกจาก environment ของ child process เพื่อไม่ให้ CLI สลับไปใช้การคิดค่าบริการ API โดยไม่ตั้งใจ
- การใช้บัญชีเดิมยังอยู่ภายใต้โควตาและเงื่อนไขของผู้ให้บริการ

## ติดตั้งและเปิดบน Linux
ต้องมี Node.js 22 ขึ้นไป

```bash
git clone https://github.com/teerapong32/officeai.git
cd officeai
npm install
npm start
```

เปิด http://127.0.0.1:4173

## เตรียมบัญชี AI
### Codex / ChatGPT
ติดตั้ง Codex CLI ตามคู่มือทางการ จากนั้นรัน:
```bash
codex login
codex login status
```
เลือก **Sign in with ChatGPT** ในหน้าต่างเบราว์เซอร์ ห้ามเลือก API Key หากต้องการใช้สิทธิ์บัญชี ChatGPT

### Gemini / Google
ติดตั้ง Gemini CLI แล้วเปิด:
```bash
gemini
```
เลือก **Sign in with Google** และทำขั้นตอนในเบราว์เซอร์ด้วยตนเอง

OfficeAI ไม่อ่าน token หรือรหัสผ่านจากไฟล์ auth ของทั้งสองโปรแกรม

## การใช้สิทธิ์แก้ไขไฟล์
- ปิดตัวเลือกแก้ไขไฟล์ไว้เป็นค่าเริ่มต้น (อ่านอย่างเดียว)
- หากเปิด ให้ระบุ path แบบเต็มของโฟลเดอร์ย่อยที่ต้องการทำงาน และติ๊กยืนยันก่อนส่งทุกครั้ง
- Codex ทำงานด้วย sandbox `workspace-write` ในโฟลเดอร์นั้น ไม่มีการใช้โหมด bypass หรือ full access\n- Gemini CLI ไม่ได้รับอนุญาตให้แก้ไขไฟล์ในรุ่นนี้
- อย่าเลือก Home ทั้งหมดหรือโฟลเดอร์ระบบ

## ตรวจสอบและทดสอบ
```bash
npm run check
npm test
```

ทดสอบ API และหน้าจอได้จากเครื่องเดียวกันเท่านั้น Server bind เฉพาะ `127.0.0.1` และตรวจ Host, Origin และ session token ไม่ควร reverse proxy หรือเปิดพอร์ตนี้สู่อินเทอร์เน็ตสาธารณะ

## ข้อจำกัดที่ต้องทราบ
- ต้องทดสอบบน Linux เครื่องของผู้ใช้ เพราะการเชื่อมต่อขึ้นกับ CLI และการล็อกอินในเครื่องนั้น
- สถานะพร้อมใช้งานเป็นการตรวจ CLI/auth preflight; การยืนยันงานจริงเกิดเมื่อส่งงานและได้รับคำตอบจาก CLI สำเร็จ
- Gemini CLI ใช้โหมด headless JSON พร้อม sandbox และ approval mode `default`; ถ้าคำสั่งต้องรอการอนุมัติแบบ interactive งานอาจหยุดด้วย timeout ได้ ให้ใช้ Codex สำหรับงานแก้ไขไฟล์
- Demo ไม่ใช่คำตอบจาก AI จริง


## Deploy หน้าเว็บบน Vercel (แยกจาก Local Bridge)

OfficeAI ใช้สถาปัตยกรรม 2 ส่วนเพื่อไม่เปิดสิทธิ์สั่งงานเครื่อง Linux ให้เซิร์ฟเวอร์สาธารณะ:

1. **Vercel** ให้บริการเฉพาะหน้าเว็บแบบ static จากโฟลเดอร์ `public/` โดยใช้ `vercel.json` ที่ root ของ repository
2. **Local Bridge** คือ `server.js` ที่ทำงานบน Linux เครื่องที่ติดตั้งและ login Codex/Gemini CLI โดย bind เฉพาะ `127.0.0.1` เท่านั้น

### ขั้นตอนตั้งค่า

1. Import repository `teerapong32/officeai` เข้า Vercel และ Deploy ด้วย Root Directory เป็น root ของ repository (ไม่ใช่ `public`) ระบบจะใช้ Output Directory `public` ตาม `vercel.json`
2. คัดลอกโดเมน Production ของ Vercel แบบเต็ม เช่น `https://ชื่อโปรเจกต์.vercel.app`
3. บน Linux ให้ตั้งค่า environment variable `OFFICEAI_ALLOWED_ORIGINS` เป็นโดเมนจริงแบบตรงตัว (ถ้ามีหลายโดเมนให้คั่นด้วย comma) ก่อนเริ่ม Local Bridge เช่น:

   ```bash
   OFFICEAI_ALLOWED_ORIGINS="https://ชื่อโปรเจกต์.vercel.app" npm start
   ```

4. เปิด OfficeAI บนโดเมน Vercel แล้วใส่ `http://127.0.0.1:4173` ในช่อง Local Bridge จากนั้นกด **เชื่อมต่อเครื่อง**
5. ตรวจสอบสถานะ Codex/Gemini ก่อนส่งงานจริง

### ข้อจำกัดและความปลอดภัย

- การเรียก AI จริงจะทำงานบน Linux เครื่องเดียวกับ Local Bridge และ CLI เท่านั้น หน้าเว็บ Vercel ไม่ได้รัน Codex/Gemini บน Vercel
- ผู้ใช้ต้องเปิด Local Bridge ไว้บนเครื่อง Linux และเปิดหน้าเว็บใน browser บนเครื่องเดียวกัน การเปิดหน้า Vercel บนมือถือหรือคอมพิวเตอร์เครื่องอื่นจะไม่เชื่อมกับ `127.0.0.1` ของ Linux เครื่องนั้น
- Local Bridge ยังคง bind เฉพาะ loopback และตรวจ Host, Origin, session token; CORS อนุญาตเฉพาะ origin ที่ระบุใน `OFFICEAI_ALLOWED_ORIGINS` เท่านั้น ห้ามใช้ wildcard หรือเปิดพอร์ตออกอินเทอร์เน็ต
- หากเปลี่ยนโดเมน Vercel (รวม Preview Deployment) ต้องเพิ่ม origin นั้นอย่างชัดเจนใน allowlist แล้ว restart Local Bridge
- ไม่ต้องใส่ API Key, secret หรือ token ของ AI ลงใน Vercel Environment Variables
- HTTPS หน้าเว็บเรียก Local Bridge ผ่าน localhost; เบราว์เซอร์บางรุ่นอาจแสดงคำขออนุญาต Local Network ให้ผู้ใช้อนุญาต

### ทดสอบก่อนใช้งาน

```bash
npm run check
npm test
```

ต้องทดสอบการเชื่อมต่อจริงจาก browser บน Linux และส่งงาน Codex/Gemini จริงอีกครั้งหลัง Deploy; การผ่าน unit tests ไม่ได้ยืนยันการทำงานของ CLI หรือ browser บนทุกเครื่อง


## ตั้งค่า OpenRouter API
เปิดเมนู **ตั้งค่า API** ในหน้า OfficeAI แล้วกรอก OpenRouter API Key และชื่อโมเดล จากนั้นกดบันทึกและทดสอบ API เลือกผู้ช่วย `OpenRouter API` ในช่องส่งงานเพื่อใช้งานจริง Key จะถูกเก็บใน `.data/settings.json` บนเครื่อง Local Bridge (สิทธิ์ไฟล์ 0600) เท่านั้น ไม่ถูกส่งไป Vercel หรือส่งกลับให้หน้าเว็บ การเรียก API มีค่าใช้จ่ายตามโมเดลและการใช้งาน โปรดตรวจสอบราคา/เครดิตในบัญชี OpenRouter ก่อน
