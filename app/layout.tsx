import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "Premed HQ", template: "%s · Premed HQ" },
  description: "Experiences, hours, reflections, programs and deadlines for the road to medical school.",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Premed", statusBarStyle: "black" },
};

export const viewport: Viewport = {
  themeColor: "#0d1110",
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="flex min-h-screen flex-col bg-canvas font-sans text-prose antialiased">{children}</body>
    </html>
  );
}
