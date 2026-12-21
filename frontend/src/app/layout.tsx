import type { Metadata, Viewport } from "next";
import "./globals.css";

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#0f5f6e",
};

export const metadata: Metadata = {
  title: "LegalMetro · IRIS LMPC Compliance System",
  description:
    "Intelligent Regulatory & Metrology Inspection System — Automated LMPC Packaged Commodities Compliance Verification",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icon-192.png",
    apple: "/apple-touch-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "IRIS LMPC",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased selection:bg-[#0f5f6e]/15 selection:text-[#0a3d47]">
        {children}
      </body>
    </html>
  );
}
