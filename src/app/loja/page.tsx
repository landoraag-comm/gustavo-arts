import type { Metadata } from "next";
import { Suspense } from "react";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/home/rest";
import { WhatsAppWidget } from "@/components/whatsapp";
import { Storefront } from "@/components/store/storefront";

export const metadata: Metadata = {
  title: "Loja",
  description: "Camisetas, moletons, bonés e produtos para barba e cabelo da Gustavo Arts. Peça pelo site e retire na loja.",
};

export default function LojaPage() {
  return (
    <div className="textured">
      <div className="backdrop" aria-hidden />
      <div className="spotlights" aria-hidden />
      <Nav />
      <main className="min-h-dvh pt-[calc(7rem+env(safe-area-inset-top))]">
        <Suspense>
          <Storefront />
        </Suspense>
      </main>
      <Footer />
      <WhatsAppWidget />
    </div>
  );
}
