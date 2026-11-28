import type { Metadata, Viewport } from "next";
import { Geist_Mono, Noto_Sans_Thai, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const notoThai = Noto_Sans_Thai({
  variable: "--font-noto-thai",
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "CLASSROOM HUB — ระบบจัดการงานและข้อมูลสถานศึกษา",
    template: "%s · CLASSROOM HUB",
  },
  description:
    "ระบบกลางสำหรับจัดการงาน วิชาเรียน ตารางเรียน สมาชิก และข้อมูลภายในสถานศึกษา",
};

export const viewport: Viewport = {
  themeColor: "#FFE15D",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="th"
      className={`${spaceGrotesk.variable} ${notoThai.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
