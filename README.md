# ตารางเรียน & โควตาขาดเรียน (Wallpaper มือถือ)

เว็บแอป Next.js (App Router, TypeScript, Tailwind CSS) สำหรับนักศึกษาไทย ทำงานฝั่ง Client-side 100% เก็บข้อมูลใน `localStorage` ไม่ต้องมีหลังบ้าน

## ฟีเจอร์หลัก
- **จัดการรายวิชา:** เพิ่ม / แก้ไข / ลบ วิชา วัน–เวลาเรียน ห้องเรียน อาจารย์ สี และตั้งค่าเกณฑ์เข้าเรียน
- **เช็กขาด / ลา / สาย:** บันทึกด่วน 1 แตะ หรือบันทึกย้อนหลังพร้อมหมายเหตุ คำนวณโควตาเกณฑ์ 80% แจ้งเตือนก่อนติด มส.
- **สร้าง Wallpaper มือถือ:** เลือก 4 ธีม (`Light`, `Dark`, `Pastel`, `Minimal`), 2 เลย์เอาต์ (การ์ดรายวัน / ตารางกริด), สัดส่วน `9:19.5` (1080×2340) และ `9:16` (1080×1920) พร้อมส่งออกเป็น PNG และรองรับ Web Share / In-app browser (LINE, IG, TikTok)
- **สำรอง / กู้คืนข้อมูล:** Export และ Import ไฟล์ `.json` ป้องกันข้อมูลหาย

## การรันในเครื่อง
```bash
npm install
npm run dev
```

## ตรวจสอบก่อน Deploy
```bash
npm run lint
npm run build
```

## วิธี Deploy ขึ้น Vercel
1. อัปโหลดโค้ดโปรเจกต์ `class-schedule-app` ขึ้น GitHub / GitLab / Bitbucket
2. เข้า [vercel.com](https://vercel.com) → กด **Add New Project** → เลือก Repository
3. Vercel จะตรวจจับ Next.js ให้อัตโนมัติ (ไม่ต้องตั้ง Environment Variables เพราะทำงานฝั่ง Client-side 100%)
4. กด **Deploy** รอประมาณ 1 นาทีก็พร้อมใช้งานและแชร์ลิงก์ได้เลย

หรือใช้ Vercel CLI:
```bash
npx vercel --prod
```
