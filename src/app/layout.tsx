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

const TITLE = "Veltrixtoken | Digital Wallet and Token Credit";
const DESCRIPTION = "Veltrixtoken is a mobile-first token wallet workspace: choose a package, submit your payment proof, track every request and reach support in one place.";

export const metadata: Metadata = {
  metadataBase: new URL("https://veltrixtoken.vercel.app"),
  title: {
    default: TITLE,
    template: "%s | Veltrixtoken",
  },
  description: DESCRIPTION,
  applicationName: "Veltrixtoken",
  manifest: "/manifest.webmanifest",
  keywords: ["Veltrixtoken", "token wallet", "wallet credit", "deposit requests", "mobile wallet"],
  authors: [{ name: "Veltrixtoken" }],
  openGraph: {
    type: "website",
    siteName: "Veltrixtoken",
    title: TITLE,
    description: "A mobile-first token wallet with clear request history and built-in support.",
    url: "https://veltrixtoken.vercel.app",
    images: [{ url: "/og-image.svg", width: 1200, height: 630, alt: "Veltrixtoken" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: "A mobile-first token wallet with clear request history and built-in support.",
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
      <head>
        {/* Applies the saved theme (dark unless the visitor chose light) before the first paint. */}
        <script dangerouslySetInnerHTML={{ __html: "try{document.documentElement.classList.toggle('dark',localStorage.getItem('vt-theme')!=='light')}catch(e){document.documentElement.classList.add('dark')}" }} />
      </head>
      <body className="min-h-full bg-background text-text antialiased">
        <ThemeProvider>
          {children}
          <PWARegister />
        </ThemeProvider>
      </body>
    </html>
  );
}
