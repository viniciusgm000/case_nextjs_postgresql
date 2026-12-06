import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Link from "next/link";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Case Bolsista PIN",
  description: "Case técnico para vaga de bolsista PIN",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-br"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <div className="justify-center flex items-center gap-4 border-b-2 border-white py-2">
          <Link href={"/"}>Início</Link>
          <Link href={"/visao-geral"}>Visão Geral</Link>
          <Link href={"/cadeia"}>Cadeia</Link>
        </div>
        {children}
      </body>
    </html>
  );
}
