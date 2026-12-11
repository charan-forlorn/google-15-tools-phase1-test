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

## 3. Firebase Spark Free Tier Hosting (แทน Firebase Studio ที่ปิดสร้างใหม่)
เนื่องจาก `firebase` CLI ยังไม่ได้ติดตั้งบนเครื่องและโปรเจกต์ยึดกฎงบ **0 บาท** (ห้ามผูก Cloud Billing):
1. สร้างโปรเจกต์แผน **Spark (Free Tier)** ที่ Firebase Console
2. คัดลอก `.firebaserc.example` เป็น `.firebaserc` แล้วใส่ Project ID
3. รัน `npx firebase-tools login` และ `npx firebase-tools deploy --only hosting,firestore:rules`
