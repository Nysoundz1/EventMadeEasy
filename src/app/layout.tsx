import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "EventWithNexGenDS | Smart Event Hosting & Onsite Attendance Platform",
    template: "%s | EventWithNexGenDS",
  },
  description:
    "Smart onsite registration, instant SMS notifications, mounted tablet kiosks, live participant databases, executive event reports, and post-event thank-you messaging.",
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
