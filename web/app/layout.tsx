import "./globals.css";
import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Hallofox · German practice",
  description:
    "Learn German with English explanations, short interactive lessons and spoken stories from A1 to C2.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/assets/fox.svg", apple: "/icon-192.png" },
};
export const viewport: Viewport = { themeColor: "#f8fafc" };

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
