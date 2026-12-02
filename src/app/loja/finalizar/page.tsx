import type { Metadata } from "next";
import { Nav } from "@/components/nav";
import { Checkout } from "@/components/store/checkout";

export const metadata: Metadata = { title: "Finalizar pedido" };

export default function FinalizarPage() {
  return (
    <div className="textured">
      <div className="backdrop" aria-hidden />
      <div className="spotlights" aria-hidden />
      <Nav />
      <main className="min-h-dvh pt-[calc(7rem+env(safe-area-inset-top))] pb-24">
        <Checkout />
      </main>
    </div>
  );
}
