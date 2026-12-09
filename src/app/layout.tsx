import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "STARWYRM | Cosmic Arcade Arena",
  description:
    "Pilot a radiant cosmic worm through a perilous starfield, devour celestial bodies, sever rivals in two, and claim the Cosmic Crown.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="h-dvh w-screen overflow-hidden bg-background text-foreground font-sans antialiased overscroll-none">
        {children}
      </body>
    </html>
  );
}
