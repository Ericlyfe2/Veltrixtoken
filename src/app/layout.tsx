import type { Metadata, Viewport } from "next";
import { Hanken_Grotesk, JetBrains_Mono, Manrope, Sora, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { PWARegister } from "@/components/pwa/pwa-register";

const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"] });
const sora = Sora({ variable: "--font-sora", subsets: ["latin"] });
const spaceGrotesk = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"] });
const hankenGrotesk = Hanken_Grotesk({ variable: "--font-hanken-grotesk", subsets: ["latin"] });
const jetbrainsMono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://veltrixtoken.vercel.app"),
  title: {
    default: "Veltrixtoken | Premium Digital Wallet Workspace",
    template: "%s | Veltrixtoken",
  },
  description: "Veltrixtoken is a premium digital wallet workspace for tracking requests, managing activity, and staying connected with secure support.",
  applicationName: "Veltrixtoken",
  manifest: "/manifest.webmanifest",
  keywords: ["Veltrixtoken", "digital wallet", "token workspace", "secure wallet", "transaction requests"],
  authors: [{ name: "Veltrixtoken" }],
  openGraph: {
    type: "website",
    siteName: "Veltrixtoken",
    title: "Veltrixtoken | Premium Digital Wallet Workspace",
    description: "A refined, secure, and responsive wallet workspace for modern digital activity.",
    url: "https://veltrixtoken.vercel.app",
    images: [{ url: "/og-image.svg", width: 1200, height: 630, alt: "Veltrixtoken" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Veltrixtoken | Premium Digital Wallet Workspace",
    description: "A refined, secure, and responsive wallet workspace for modern digital activity.",
    images: ["/og-image.svg"],
  },
  icons: {
    icon: [{ url: "/icons/icon-192.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/icon-192.svg" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#B5121B",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${manrope.variable} ${sora.variable} ${spaceGrotesk.variable} ${hankenGrotesk.variable} ${jetbrainsMono.variable} h-full`}>
      <body className="min-h-full bg-background text-text antialiased">
        <ThemeProvider>
          {children}
          <PWARegister />
        </ThemeProvider>
      </body>
    </html>
  );
}
