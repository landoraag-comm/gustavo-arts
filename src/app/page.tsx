import { Hero } from "@/components/home/hero";
import { Services } from "@/components/home/services";
import { Barbers } from "@/components/home/barbers";
import { Contact, FinalCta, Footer, HowItWorks, Space } from "@/components/home/rest";
import { Loader } from "@/components/loader";
import { Manifesto } from "@/components/home/manifesto";
import { StoreShowcase } from "@/components/home/store";
import { Reviews } from "@/components/home/reviews";
import { Nav } from "@/components/nav";
import { ServiceBand } from "@/components/ornaments";
import { WhatsAppWidget } from "@/components/whatsapp";

export default function Home() {
  return (
    <div className="textured">
      <div className="backdrop" aria-hidden />
      <div className="spotlights" aria-hidden />
      <Loader />
      <Nav />
      <main>
        <Hero />
        <ServiceBand />
        <Services />
        <Manifesto />
        <Barbers />
        <StoreShowcase />
        <HowItWorks />
        <Space />
        <Reviews />
        <Contact />
        <FinalCta />
      </main>
      <Footer />
      <WhatsAppWidget />
    </div>
  );
}
