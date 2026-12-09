import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const inter = Inter({ subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: {
    default: "East African Spirit Sales System",
    template: "%s | EAS Sales",
  },
  description: "Sales management system for East African Spirit (T) Ltd",
  applicationName: "EAS Sales",
  manifest: "/manifest.webmanifest",
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  // iOS "Add to Home Screen": opens full screen with the app's own title.
  appleWebApp: { capable: true, title: "EAS Sales", statusBarStyle: "black-translucent" },
  // Chrome's current name for the standalone flag (the apple- one is deprecated but still needed on iOS).
  other: { "mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1c1411" },
    { media: "(prefers-color-scheme: dark)", color: "#110d0b" },
  ],
  width: "device-width",
  initialScale: 1,
  // Lets the layout use the full screen on notched phones; safe-area padding is applied in the shell.
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
