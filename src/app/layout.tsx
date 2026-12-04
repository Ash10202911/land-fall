import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { I18nProvider } from "@/components/i18n-provider";
import { BRAND } from "@/lib/brand";
import { HTML_LANG } from "@/lib/i18n";
import { getLocale, getT, messagesFor } from "@/lib/i18n/server";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const SHARE_TITLE = "CargoTribe: Freight's easier with friends";
const DESCRIPTION =
  "The community where freight agents and forwarders meet to move cargo into and out of Australia and New Zealand. Post a job, get sealed quotes, award the best one.";

export const metadata: Metadata = {
  // Makes the share image and URLs absolute, which LinkedIn and others require.
  metadataBase: new URL(`https://www.${BRAND.domain}`),
  title: { default: "CargoTribe: sealed freight quotes", template: "%s | CargoTribe" },
  description: DESCRIPTION,
  applicationName: "CargoTribe",
  // What LinkedIn, WhatsApp, Slack and others show for a shared link. The picture is app/opengraph-image.tsx.
  openGraph: {
    type: "website",
    // One address for every share. Without it Facebook treats "/" (which redirects) and "/sign-in" as
    // different pages. App pages are private, so a shared app link should show the home card anyway.
    url: "/",
    siteName: BRAND.name,
    locale: "en_AU",
    title: SHARE_TITLE,
    description: DESCRIPTION,
  },
  twitter: { card: "summary_large_image", title: SHARE_TITLE, description: DESCRIPTION },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: { capable: true, title: "CargoTribe", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#111b36",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const t = await getT();
  return (
    <html lang={HTML_LANG[locale]} className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full">
        <I18nProvider locale={locale} messages={messagesFor(locale)}>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-3 focus:text-sm focus:shadow"
          >
            {t("Skip to main content")}
          </a>
          {children}
        </I18nProvider>
      </body>
    </html>
  );
}
