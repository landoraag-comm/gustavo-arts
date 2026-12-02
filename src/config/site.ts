/**
 * Informações da Gustavo Arts — Barber & Store.
 * Troque aqui sempre que algo mudar — o site inteiro lê deste arquivo.
 *
 * ⚠ PENDENTE: endereço, cidade, Instagram e WhatsApp ainda são provisórios.
 */
export const site = {
  name: "Gustavo Arts",
  tagline: "Barber & Store",
  slogan: "Corte na cadeira, estilo na vitrine.",
  since: 2012,
  city: "Cidade — SP",
  address: {
    street: "Endereço a confirmar, 115",
    district: "Centro",
    city: "Cidade — SP",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Gustavo+Arts+Barber+%26+Store",
    mapsEmbed: "https://www.google.com/maps?q=Gustavo+Arts+Barber+Store&output=embed",
  },
  instagram: {
    handle: "@gustavoarts",
    url: "https://www.instagram.com/gustavoarts/",
  },
  /**
   * WhatsApp da loja — PENDENTE.
   * Formato internacional só com números: 55 + DDD + número (ex.: 5515999999999).
   */
  whatsapp: "5515000000000",
  whatsappMessage: "Olá! Vim pelo site da Gustavo Arts e tenho uma dúvida.",
  /** Foto de fundo do topo do site: a fachada da loja. */
  heroImage: "/fotos/fachada.jpg",
  /** Versão quadrada para o celular (mostra a fachada inteira sem ocupar a tela toda). */
  heroImageMobile: "/fotos/fachada-mobile.jpg",
  /** Horário geral exibido no site (o de cada barbeiro é configurado no painel). */
  hours: [
    { days: "Segunda a sexta", time: "09h – 19h" },
    { days: "Sábado", time: "08h – 17h" },
    { days: "Domingo", time: "Fechado" },
  ],
  /** Quantos dias à frente o cliente pode agendar. */
  bookingWindowDays: 30,
  /** Intervalo padrão da agenda, em minutos (cada barbeiro pode mudar o seu). */
  slotMinutes: 60,
  /** Loja: retirada é sempre grátis; entrega tem taxa fixa (o dono combina pelo WhatsApp se for longe). */
  store: {
    deliveryFee: 10,
    /** Acima deste valor a entrega é grátis (0 = nunca). */
    freeDeliveryFrom: 250,
    pixKey: "", // ex.: CNPJ, e-mail ou celular — aparece no pedido quando o cliente escolhe Pix
  },
} as const;

export function whatsappLink(text: string = site.whatsappMessage) {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
}
