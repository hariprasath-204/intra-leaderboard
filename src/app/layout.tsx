import type { Metadata } from "next";
import { FirebaseAnalytics } from "@/components/FirebaseAnalytics";
import "./globals.css";

export const metadata: Metadata = {
  title: "Codathon 2K26 | Intra-Codathon Grand Finale",
  description:
    "Official Wizarding World themed Winner Reveal & Leaderboard Console for Intra-Codathon Final 2K26.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased dark">
      <body className="min-h-full flex flex-col bg-ww-void text-[#e6e8ed] selection:bg-ww-gold/30 selection:text-ww-gold-light">
        <FirebaseAnalytics />
        {children}
      </body>
    </html>
  );
}
