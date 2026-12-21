import type { Metadata, Viewport } from "next";
import "@fontsource/dm-sans/400.css";
import "@fontsource/dm-sans/600.css";
import "@fontsource/dm-sans/700.css";
import "./globals.css";
import Register from "@/components/register";
export const metadata: Metadata = {
  title: "BoxBande · Dein Brotdosen-Assistent",
  description: "Brotdosen, Wochenplan und Einkauf für deine Familie.",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "BoxBande" },
  icons: { apple: "/icons/apple.png" },
};
export const viewport: Viewport = {
  themeColor: "#244D3E",
  viewportFit: "cover",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>
        {children}
        <Register />
      </body>
    </html>
  );
}
