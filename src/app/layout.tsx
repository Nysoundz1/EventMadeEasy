import type { Metadata } from "next";
import { Toaster } from "sonner";
import { getSiteUrl } from "@/lib/env";
import "./globals.css";

const siteUrl = getSiteUrl();
const defaultTitle =
  "EventWithNexGenDS | Smart Event Hosting & Onsite Attendance Platform";
const defaultDescription =
  "Smart onsite registration, instant SMS notifications, mounted tablet kiosks, live participant databases, executive event reports, and post-event thank-you messaging.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: defaultTitle,
    template: "%s | EventWithNexGenDS",
  },
  description: defaultDescription,
  openGraph: {
    type: "website",
    locale: "en_GH",
    url: siteUrl,
    siteName: "EventWithNexGenDS",
    title: defaultTitle,
    description: defaultDescription,
  },
  twitter: {
    card: "summary_large_image",
    title: defaultTitle,
    description: defaultDescription,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
