import type { Metadata, Viewport } from "next";
import { Anuphan } from "next/font/google";
import "./globals.css";

const anuphan = Anuphan({
  variable: "--font-anuphan",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const APP_TITLE = "ตารางเรียน & โควตาขาดเรียน | จัดตารางเป็น Wallpaper มือถือ";
const APP_DESCRIPTION =
  "เว็บแอปฟรีสำหรับนักศึกษาไทย จัดตารางเรียนเป็นวอลเปเปอร์มือถือความละเอียดสูง (PNG) พร้อมระบบนับโควตาขาดเรียนเกณฑ์ 80% เก็บข้อมูลในเครื่องอัตโนมัติ ไม่ต้องสมัครสมาชิก";

export const metadata: Metadata = {
  title: APP_TITLE,
  description: APP_DESCRIPTION,
  applicationName: "ตารางเรียน & โควตาขาดเรียน",
  keywords: [
    "ตารางเรียน",
    "วอลเปเปอร์ตารางเรียน",
    "โควตาขาดเรียน",
    "เช็กขาดเรียน 80%",
    "นักศึกษาไทย",
    "ติด มส.",
  ],
  openGraph: {
    type: "website",
    locale: "th_TH",
    title: APP_TITLE,
    description: APP_DESCRIPTION,
    siteName: "ตารางเรียน & โควตาขาดเรียน",
  },
  twitter: {
    card: "summary_large_image",
    title: APP_TITLE,
    description: APP_DESCRIPTION,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f5f6fb",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className={`${anuphan.variable} h-full antialiased`}>
      <body className="min-h-full font-sans text-slate-900 selection:bg-indigo-600 selection:text-white">
        {children}
      </body>
    </html>
  );
}
