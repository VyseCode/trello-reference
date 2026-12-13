import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Boardly — boards, lists & cards",
  description: "Boardly is a fictional Trello-inspired reference clone. Not affiliated with Trello.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
