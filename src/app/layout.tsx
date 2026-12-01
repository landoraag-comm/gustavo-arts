import type { Metadata, Viewport } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { site } from "@/config/site";

export const metadata: Metadata = {
  // endereço público do site — usado para montar os links absolutos do preview (WhatsApp etc.)
  metadataBase: new URL("https://gustavo-arts.web.app"),
  title: {
    default: `${site.name} — Barbearia em Itapeva`,
    template: `%s · ${site.name}`,
  },
  description: `${site.tagline}. Barbearia em Itapeva-SP. Escolha seu barbeiro e agende online. ${site.address.street}, ${site.address.district}.`,
  icons: { icon: "/brand/icon.svg" },
  openGraph: {
    title: `${site.name} — Barbearia em Itapeva`,
    description: `${site.slogan} Agende seu horário online ✂️`,
    url: "/",
    siteName: site.name,
    locale: "pt_BR",
    type: "website",
    // card que aparece ao mandar o link no WhatsApp/Instagram/Facebook (1200×630)
    images: [{ url: "/og-image.jpg?v=7", width: 1200, height: 630, alt: `${site.name} — Barbearia em Itapeva` }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${site.name} — Barbearia em Itapeva`,
    description: site.slogan,
    images: ["/og-image.jpg?v=7"],
  },
};

export const viewport: Viewport = {
  themeColor: "#09090a",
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
          href="https://fonts.googleapis.com/css2?family=Bodoni+Moda:opsz,wght@6..96,500&family=Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,300..700&family=Jost:wght@300..600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-dvh">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
