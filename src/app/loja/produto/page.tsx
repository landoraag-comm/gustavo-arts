import type { Metadata } from "next";
import { Suspense } from "react";
import { Nav } from "@/components/nav";
import { Footer } from "@/components/home/rest";
import { WhatsAppWidget } from "@/components/whatsapp";
import { ProductPage } from "@/components/store/product-page";

export const metadata: Metadata = { title: "Produto" };

export default function ProdutoPage() {
  return (
    <div className="textured">
      <div className="backdrop" aria-hidden />
      <div className="spotlights" aria-hidden />
      <Nav />
      <main className="min-h-dvh pt-[calc(6.5rem+env(safe-area-inset-top))]">
        <Suspense>
          <ProductPage />
        </Suspense>
      </main>
      <Footer />
      <WhatsAppWidget />
    </div>
  );
}
