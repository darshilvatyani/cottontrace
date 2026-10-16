import type { Metadata, Viewport } from "next";
import { Fraunces, Hanken_Grotesk, JetBrains_Mono, Noto_Sans_Devanagari } from "next/font/google";
import { Toaster } from "sonner";
import { LocaleProvider } from "@/components/i18n-provider";
import { getLocale } from "@/lib/i18n-server";
import "./globals.css";

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  axes: ["SOFT", "opsz"],
  style: ["normal", "italic"],
});

const hanken = Hanken_Grotesk({
  variable: "--font-hanken",
  subsets: ["latin"],
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

// Hindi glyphs: the Latin fonts above have none, so the stacks fall through to this.
const devanagari = Noto_Sans_Devanagari({
  variable: "--font-devanagari",
  subsets: ["devanagari"],
});

export const metadata: Metadata = {
  title: {
    default: "CottonTrace — Seed-to-Cloth Traceability",
    template: "%s · CottonTrace",
  },
  description:
    "Blockchain-enabled traceability, IoT, AI and Digital Product Passports for the cotton textile value chain.",
};

export const viewport: Viewport = {
  themeColor: "#141b45",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html lang={locale} className={`${fraunces.variable} ${hanken.variable} ${jetbrains.variable} ${devanagari.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#fbf8f2",
              border: "1px solid #d9cfbd",
              color: "#1c1a16",
              fontFamily: "var(--font-hanken)",
            },
          }}
        />
      </body>
    </html>
  );
}
