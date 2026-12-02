import { Suspense } from "react";
import type { Metadata } from "next";
import { Nav } from "@/components/nav";
import { WhatsAppWidget } from "@/components/whatsapp";
import { BookingFlow } from "@/components/booking/flow";

export const metadata: Metadata = { title: "Agendar horário" };

export default function AgendarPage() {
  return (
    <div className="textured">
      <div className="backdrop" aria-hidden />
      <div className="spotlights" aria-hidden />
      <Nav />
      <main className="min-h-dvh pt-[calc(7rem+env(safe-area-inset-top))] pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pb-24">
        <Suspense>
          <BookingFlow />
        </Suspense>
      </main>
      <WhatsAppWidget raised />
    </div>
  );
}
