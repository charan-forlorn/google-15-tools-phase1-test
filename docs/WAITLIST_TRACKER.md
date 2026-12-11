# Waitlist & Deployment Follow-up Tracker

เอกสารติดตามงานส่วนเสริมและขั้นตอน Deploy บนแผน **Spark Free Tier (0 บาท)**

## 1. สถานะเครื่องมือที่รอการเปิดสิทธิ์ / Retest
| เครื่องมือ | สถานะล่าสุด (11 ธ.ค. 2026) | เงื่อนไขในการทดสอบซ้ำ |
| :--- | :--- | :--- |
| **Learn Your Way** | ติด Waitlist (อัปโหลด PDF ส่วนตัว) | รอรับอีเมลอนุมัติสิทธิ์จาก Google Labs |
| **Disco (GenTabs)** | ติด Waitlist / macOS Only | รอเปิดรองรับ Windows และหลุดคิว Waitlist |
| **Mixboard** | ใช้งานไม่ได้ในรอบทดสอบจริง | ตรวจซ้ำที่ `https://labs.google/mixboard` เมื่อมีการอัปเดต |

## 2. Flow Music Media Dropzone (`assets/media/`) — ✅ เสร็จสมบูรณ์
นำไฟล์ `.mp3` ที่ทดสอบสร้างจาก `https://flowmusic.app` ทั้ง 7 แทร็กเข้าสู่ `assets/media/` และซิงก์เข้า `assets/manifest.json` เรียบร้อยแล้ว (`Before the Silence.mp3`, `Horizon in Motion.mp3`, `In My Head.mp3`, `Nothing's Gone.mp3`, `Rear-View Glass.mp3`, `Second Street.mp3`, `จังหวะของเรา.mp3`) พร้อมเล่นใน `index.html` ทันที

## 3. Firebase Spark Free Tier Hosting — ✅ Deploy สำเร็จ (0 บาท)
- **Project ID**: `kopiflow-phase1-charan-0thb` (Spark Plan — No-cost $0/month)
- **Live Hosting URL**: `https://kopiflow-phase1-charan-0thb.web.app`
- **Simulator URL**: `https://kopiflow-phase1-charan-0thb.web.app/google-15-tools-simulator.html`
- Deploy ผ่าน `npx firebase-tools deploy --only hosting` สำเร็จโดยไม่ผูก Cloud Billing
