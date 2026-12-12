import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "OLFi Admin",
  description: "OLFi Admin Panel - manage banks, products, users, and application operations",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-gray-950 text-gray-100 antialiased">
        {children}
      </body>
    </html>
  );
}
