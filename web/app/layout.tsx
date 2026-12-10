import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Problem Hunter",
  description: "Problèmes techniques collectés pour s'entraîner à les résoudre",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <header className="top">
          <Link href="/" className="brand">Problem Hunter</Link>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
