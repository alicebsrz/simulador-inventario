import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/Navbar";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "COPAPA - Logística",
  description: "Simulador de Inventário e Logística",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className={`${inter.className} bg-[#0B0B0C] text-zinc-100 min-h-screen flex flex-col antialiased`}>

        <Navbar />

        <main className="flex-1 w-full bg-[#0B0B0C]">
          <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10">
            {children}
          </div>
        </main>

      </body>
    </html>
  );
}