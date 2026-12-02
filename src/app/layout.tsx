import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const dejavuCondensed = localFont({
  src: [
    {
      path: "../fonts/DejaVuSansCondensed.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../fonts/DejaVuSansCondensed-Oblique.ttf",
      weight: "400",
      style: "italic",
    },
    {
      path: "../fonts/DejaVuSansCondensed-Bold.ttf",
      weight: "700",
      style: "normal",
    },
    {
      path: "../fonts/DejaVuSansCondensed-BoldOblique.ttf",
      weight: "700",
      style: "italic",
    },
  ],
  variable: "--font-dejavu-condensed",
  display: "swap",
});

const dejavuSans = localFont({
  src: [
    {
      path: "../fonts/DejaVuSans.ttf",
      weight: "400",
      style: "normal",
    },
    {
      path: "../fonts/DejaVuSans-Bold.ttf",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-dejavu-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "hirebinge — Hire the way you binge: one more, then one more.",
  description:
    "Pre-vetted tech interns from India’s top talent pool. Paid internships starting at ₹10,000 per month for individuals, college tech clubs, and hiring companies.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${dejavuCondensed.variable} ${dejavuSans.variable}`}
    >
      <body className="min-h-screen bg-white text-black antialiased selection:bg-black selection:text-white">
        {children}
      </body>
    </html>
  );
}
