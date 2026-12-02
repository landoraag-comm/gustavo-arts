import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { site } from "@/config/site";

export const metadata: Metadata = {
  // endereço público do site — usado para montar os links absolutos do preview (WhatsApp etc.)
  metadataBase: new URL("https://gustavo-arts.web.app"),
  title: {
    default: `${site.name} — Barber & Store`,
    template: `%s · ${site.name}`,
  },
  description: `${site.tagline}. Barbearia e loja de roupas desde ${site.since}: agende seu corte online e compre na vitrine da loja.`,
  icons: {
    icon: [
      { url: "/brand/favicon-gustavo-arts.svg", type: "image/svg+xml" },
      { url: "/brand/icon-32.png", sizes: "32x32", type: "image/png" },
    ],
    apple: { url: "/brand/icon-180.png", sizes: "180x180" },
  },
  openGraph: {
    title: `${site.name} — Barber & Store`,
    description: `${site.slogan} Agende seu corte e confira a loja ✂️`,
    url: "/",
    siteName: site.name,
    locale: "pt_BR",
    type: "website",
    // card que aparece ao mandar o link no WhatsApp/Instagram/Facebook (1200×630)
    images: [{ url: "/og-gustavo-arts.jpg", width: 1200, height: 630, alt: `${site.name} — Barber & Store` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — Barber & Store`,
    description: site.slogan,
    images: ["/og-gustavo-arts.jpg"],
  },
};

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  width: "device-width",
  initialScale: 1,
  // ocupa a tela toda e respeita as "áreas seguras" (barra do navegador, notch, barra de gestos)
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@500..800&family=Manrope:wght@300..800&family=Kaushan+Script&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-dvh">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
