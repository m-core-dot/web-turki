import type { Metadata } from "next";
import { Inter, Outfit } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";

const inter = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-inter",
});

const outfit = Outfit({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-outfit",
});

export const metadata: Metadata = {
  title: {
    default: "MTAS — Mumtaza Turkey Admission System",
    template: "%s | MTAS",
  },
  description:
    "Pendampingan pendaftaran mahasiswa Indonesia ke universitas di Turki oleh Mumtaza Center.",
  icons: {
    icon: "/logo.png",
    shortcut: "/logo.png",
    apple: "/logo.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={`${inter.variable} ${outfit.variable} h-full`}>
      <body className="min-h-full antialiased">
        {children}
        <ToastProvider />
      </body>
    </html>
  );
}
