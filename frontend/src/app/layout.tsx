import type { Metadata, Viewport } from "next";
import { ThemeProvider } from "@/lib/theme";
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

const THEME_INIT_SCRIPT = `(function(){try{var m=localStorage.getItem('iris_theme_mode')||'auto';var r=m==='dark'||(m==='auto'&&window.matchMedia('(prefers-color-scheme: dark)').matches)?'dark':'light';document.documentElement.setAttribute('data-theme',r);document.documentElement.setAttribute('data-theme-mode',m);if(r==='dark')document.documentElement.classList.add('dark');}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased selection:bg-[#0f5f6e]/15 selection:text-[#0a3d47]">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
