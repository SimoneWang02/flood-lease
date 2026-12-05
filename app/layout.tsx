import type { Metadata, Viewport } from "next";
import { Atkinson_Hyperlegible_Next, Overpass } from "next/font/google";
import "./globals.css";

// Body: designed by the Braille Institute for low-vision readers.
const body = Atkinson_Hyperlegible_Next({
  variable: "--font-atkinson",
  subsets: ["latin", "latin-ext"],
});

// Headings: an open take on Highway Gothic, the typeface of US street and road signs.
const display = Overpass({
  variable: "--font-overpass",
  subsets: ["latin", "latin-ext"],
});

export const metadata: Metadata = {
  title: "FloodLease: flood risk and your lease, for NYC renters",
  description:
    "Check an NYC address for heavy-rain and coastal flooding, lead water pipes, and the flood disclosure your lease must include.",
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
