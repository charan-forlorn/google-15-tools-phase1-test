# Google 15-Tool Connectivity — Zero-Cost End-to-End Test Repo

โปรเจกต์ทดสอบการเชื่อมต่อและใช้งานจริงของเครื่องมือ Google AI ภายใต้งบประมาณ **0 บาท (Strict 0 THB)** โดยไม่ผูก Cloud Billing หรือใช้ Paid API

## สรุปผลการทดสอบจริง (11 ธ.ค. 2026)

- **ผ่าน (0 บาท):** Google Stitch MCP (`https://stitch.googleapis.com/mcp`), Google Flow Studio (`https://flow.google.com/` ผ่าน `flow-mcp` → `assets/brand/flow-studio-kopiflow-hero.jpeg`, 0 เครดิต), Pomelli (`assets/brand/github_brand_book_by_pomelli.pdf`), NotebookLM (3 ACTIVE sources / 22,503 tokens), Flow Music (`https://flowmusic.app` — 7 แทร็ก `.mp3` ใน `assets/media/`), Firebase Hosting Spark Free Tier ([kopiflow-phase1-charan-0thb.web.app](https://kopiflow-phase1-charan-0thb.web.app/)), และ 3-Tier Zero-Cost Router (`Ollama` + `NVIDIA NIM`)
- **ปิดตัว / ติด Gate / Waitlist:** Firebase Studio (ปิดสร้าง Workspace ใหม่ 22 มิ.ย. 2026 / Sunset 22 มี.ค. 2027), Jules (Read-Only / Error, Sunset 31 ธ.ค. 2026), Code Wiki (Catalog Gate → ทดแทนด้วย `scripts/generate-wiki.mjs`), Opal (ปิดตัว 17 พ.ย. 2026), Mixboard (ใช้งานไม่ได้), Learn Your Way (Waitlist), Disco (Waitlist / macOS only)
- **รายงานฉบับโต้ตอบ:** เปิด [google-15-tools-simulator.html](https://kopiflow-phase1-charan-0thb.web.app/google-15-tools-simulator.html) เพื่อดูผลเทสทั้งหมดและจำลองการทำงานของ 3-Tier Router

## โครงสร้างหลัก

- `src/model-router.mjs`: 3-Tier Zero-Cost Router (`gemma4:e2b` → `nemotron-3.5-super-vl-120b-a12b` → `nemotron-3-ultra-550b-a55b` พร้อม SSE streaming และ Auto Fallback)
- `scripts/gemini-ollama-proxy.mjs`: Local Gemini-compatible Proxy บน `http://127.0.0.1:11435`
- `scripts/generate-wiki.mjs`: Auto Code Wiki Generator สร้าง `docs/WIKI.md`
- `scripts/sync-assets-manifest.mjs`: ซิงก์ไฟล์แบรนด์/มีเดีย/ความรู้เข้า `assets/manifest.json`
- `src/firebase-client.mjs`, `firebase.json`, `firestore.rules`: โครงสร้าง Firebase Spark Free Tier (Zero Billing)
- `stitch-mcp-template.json`: เทมเพลต Remote HTTP MCP Config สำหรับ `mcp_config.json`

## คำสั่งใช้งาน

```bash
npm test       # รันชุดทดสอบ Phase 2, Phase 3, Auto Wiki และ E2E (UI + Proxy + Ollama)
npm run sync   # ซิงก์ไฟล์ใน assets/ เข้า assets/manifest.json
npm run wiki   # สร้าง docs/WIKI.md ใหม่ด้วย 3-Tier Router
npm run proxy  # เปิด Local Proxy ที่ http://127.0.0.1:11435
```
