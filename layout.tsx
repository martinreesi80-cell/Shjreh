import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
export const metadata: Metadata = {
  title: "خاندان | ریشه‌ها، پیوندها، خاطره‌ها",
  description: "داستان خانوادهٔ خود را بسازید. شجرنامهٔ فارسی، مدیریت خاندان‌ها، روابط خانوادگی، تاریخ شمسی، میلادی و قمری و آلبوم خاطرات.",
  applicationName: "خاندان",
  icons: { icon: "/icon.svg" },
};
export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="fa" dir="rtl"><body>{children}</body></html>;
}
