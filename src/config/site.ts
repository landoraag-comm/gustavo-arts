/**
 * Informações da Gustavo Arts — Barber & Store.
 * Troque aqui sempre que algo mudar — o site inteiro lê deste arquivo.
 * Dados do perfil do Google e do Instagram (@gustavoarts_barber.shop).
 * ⚠ Confirme a chave Pix com o Gustavo (store.pixKey).
 */
export const site = {
  name: "Gustavo Arts",
  tagline: "Barber & Store",
  slogan: "Corte na cadeira, estilo na vitrine.",
  since: 2012,
  city: "Piraju — SP",
  address: {
    street: "Av. Dr. Domingos Teodoro Gallo, 121",
    district: "Centro",
    city: "Piraju — SP",
    zip: "18800-000",
    mapsUrl: "https://www.google.com/maps/search/?api=1&query=Barbearia+Gustavo+Art%27s%2C+Av.+Dr.+Domingos+Teodoro+Gallo%2C+121%2C+Piraju+SP",
    mapsEmbed: "https://www.google.com/maps?q=Av.+Dr.+Domingos+Teodoro+Gallo,+121+-+Centro,+Piraju+-+SP&output=embed",
  },
  instagram: {
    handle: "@gustavoarts_barber.shop",
    url: "https://www.instagram.com/gustavoarts_barber.shop/",
  },
  phone: "(14) 99907-7099",
  /** WhatsApp da loja: 55 + DDD + número, só números. */
  whatsapp: "5514999077099",
  whatsappMessage: "Olá! Vim pelo site da Gustavo Arts e tenho uma dúvida.",
  /** Foto de fundo do topo do site: a fachada da loja. */
  heroImage: "/fotos/fachada.jpg",
  /** Versão quadrada para o celular (mostra a fachada inteira sem ocupar a tela toda). */
  heroImageMobile: "/fotos/fachada-mobile.jpg",
  /** Horário geral exibido no site (o de cada barbeiro é configurado no painel). */
  hours: [
    { days: "Terça a sexta", time: "09h – 19h" },
    { days: "Sábado", time: "08h – 18h" },
    { days: "Domingo e segunda", time: "Fechado" },
  ],
  /** Nota e avaliações reais do perfil do Google (atualize de vez em quando). */
  google: {
    rating: 4.8,
    count: 49,
    url: "https://www.google.com/search?q=Barbearia+Gustavo+Art%27s+Piraju#lrd=0x94c1aa930d9fd655:0x683e36fa962e9798,1,,,,",
    reviews: [
      { name: "Rafael F.", when: "4 anos atrás", text: "Atendimento top, muitas variedades de moda masculina, e o corte sempre de alto nível." },
      { name: "Juliana B.", when: "8 anos atrás", text: "O melhor de Piraju, recomendo." },
      { name: "Lucas A.", when: "6 anos atrás", text: "Muito bom o corte, o lugar e o profissional!" },
      { name: "Carlos Augusto S.", when: "6 anos atrás", text: "Eu e meu filho só cortamos nosso cabelo lá com o Gustavo." },
      { name: "Lielvis P.", when: "5 anos atrás", text: "Excelente trabalho, gostei, recomendarei e continuarei a ser cliente." },
      { name: "Lelis A.", when: "9 anos atrás", text: "Cortes de cabelo modernos!" },
      { name: "Victor S.", when: "8 anos atrás", text: "Desenrola nos cortes 💥💥" },
    ],
  },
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
