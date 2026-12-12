import "./globals.css";
import { Inter } from "next/font/google";
const inter = Inter({ subsets: ["latin"], display: "swap" });
export const metadata = { title: "B3TR Alerts", description: "Live B3TR price alerts", manifest: "/manifest.json", appleWebApp: { capable: true, title: "B3TR Alerts" } };
export const viewport = { themeColor: "#2563eb", width: "device-width", initialScale: 1 };
export default function Root({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.dataset.theme=localStorage.getItem('theme')||'light'}catch(e){}" }} /></head>
      <body className={inter.className}>{children}</body>
    </html>
  );
}
