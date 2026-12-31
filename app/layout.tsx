import type { Metadata, Viewport } from "next";
import "./globals.css";
import Welcome from "./Welcome";

export const metadata: Metadata = {
  title: "QUIETBUILD FIT",
  description: "Build workout routines, track habits and beat your personal bests.",
  appleWebApp: { capable: true, title: "QuietBuild", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-GB">
      <body>
        <Welcome>{children}</Welcome>
      </body>
    </html>
  );
}
