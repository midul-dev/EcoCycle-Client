import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Toaster } from "sonner";
import { AiChatbotWidget } from "@/components/shared/ai-chatbot-widget";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "EcoCycle — Smart Waste Collection & Recycling",
  description:
    "Schedule waste pickups, track recycling impact, and manage smart collection operations with EcoCycle.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full overflow-x-clip flex flex-col">
        {children}
        <AiChatbotWidget />
        <Toaster richColors position="top-right" />
      </body>
    </html>
  );
}
