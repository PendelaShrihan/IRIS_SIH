import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "LegalMetro · IRIS LMPC Compliance System",
  description:
    "Intelligent Regulatory & Metrology Inspection System — Automated LMPC Packaged Commodities Compliance Verification",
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
