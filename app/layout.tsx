import type { Metadata } from "next";
import "./globals.css";
import Header from "@/components/Header";

export const metadata: Metadata = {
  title: "Tuquero & Co. - Furniture Sourcing with Tuquero & Co",
  description: "Solving the furniture supply problem for Maui residents through curated sourcing and shared container shipping.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-background">
        <Header />
        {children}
      </body>
    </html>
  );
}


