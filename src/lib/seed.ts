import type { Barber, DaySchedule, Service, Weekday } from "./types";

/**
 * Dados iniciais.
 * - Catálogo: catálogo base de cortes, barbas e combos
 *   (valores sugeridos — o dono ajusta em Painel → Catálogo).
 * - Horário padrão de todo barbeiro novo: terça a sexta 9h–19h e sábado 8h–18h, de uma em uma hora.
 */

export const DEFAULT_SLOT_MINUTES = 60;

const d = (open: boolean, start = "08:00", end = "18:00"): DaySchedule => ({
  open,
  start,
  end,
  breakStart: null,
  breakEnd: null,
});

/** Semana padrão (horário da loja): ter–sex 09:00–19:00, sáb 08:00–18:00, dom e seg fechado. */
export const defaultWeekly = (): Record<Weekday, DaySchedule> => ({
  0: d(false),
  1: d(false),
  2: d(true, "09:00", "19:00"),
  3: d(true, "09:00", "19:00"),
  4: d(true, "09:00", "19:00"),
  5: d(true, "09:00", "19:00"),
  6: d(true, "08:00", "18:00"),
});

let o = 0;
const s = (x: Omit<Service, "order">): Service => ({ ...x, order: ++o });

export const seedServices: Service[] = [
  // ── Cortes ──
  s({ id: "corte", name: "Corte social", price: 35, duration: 40, category: "corte", featured: true, description: "O clássico: máquina e tesoura, laterais baixas e acabamento discreto." }),
  s({ id: "degrade", name: "Degradê", price: 40, duration: 45, category: "corte", featured: true, description: "Fade baixo, médio ou alto — transição suave da pele ao volume." }),
  s({ id: "navalhado", name: "Navalhado", price: 45, duration: 50, category: "corte", featured: true, description: "Degradê finalizado na navalha, com a pele bem limpa nas laterais." }),
  s({ id: "corte-tesoura", name: "Corte na tesoura", price: 45, duration: 50, category: "corte", description: "Todo na tesoura, para quem gosta de comprimento e textura." }),
  s({ id: "corte-maquina", name: "Corte só na máquina", price: 25, duration: 30, category: "corte", description: "Mesmo pente na cabeça toda, rápido e prático." }),
  s({ id: "corte-infantil", name: "Corte infantil", price: 30, duration: 30, category: "corte", description: "Para os pequenos, até 10 anos." }),

  // ── Barba ──
  s({ id: "barba", name: "Barba tradicional", price: 30, duration: 30, category: "barba", description: "Desenho, alinhamento e acabamento." }),
  s({ id: "barba-toalha", name: "Barba com toalha quente", price: 35, duration: 40, category: "barba", featured: true, description: "O ritual completo: toalha quente, óleo e navalha." }),
  s({ id: "barba-navalhada", name: "Barba navalhada", price: 35, duration: 30, category: "barba", description: "Contorno marcado e acabamento rente na navalha." }),
  s({ id: "barba-degrade", name: "Barba degradê", price: 35, duration: 30, category: "barba", description: "Barba esfumada na lateral, emendando com o corte." }),
  s({ id: "barba-aparar", name: "Aparar a barba", price: 20, duration: 20, category: "barba", description: "Só manutenção do tamanho e do contorno." }),
  s({ id: "cavanhaque", name: "Cavanhaque", price: 15, duration: 20, category: "barba" }),

  // ── Combos ──
  s({ id: "corte-barba", name: "Corte + Barba", price: 60, duration: 60, category: "combo", featured: true, description: "O combo clássico: corte e barba desenhada." }),
  s({ id: "degrade-barba", name: "Degradê + Barba", price: 65, duration: 60, category: "combo", description: "Fade com barba alinhada na mesma linha." }),
  s({ id: "corte-barba-sobrancelha", name: "Corte + Barba + Sobrancelha", price: 65, duration: 60, category: "combo", featured: true, description: "O pacote completo para sair renovado." }),
  s({ id: "corte-sobrancelha", name: "Corte + Sobrancelha", price: 40, duration: 45, category: "combo", description: "Corte completo com alinhamento da sobrancelha." }),
  s({ id: "corte-lavagem", name: "Corte + Lavagem + Finalização", price: 50, duration: 60, category: "combo", description: "Corte, lavagem pós-corte e finalização com produto." }),

  // ── Química ──
  s({ id: "luzes", name: "Luzes (mechas)", price: 100, duration: 90, category: "quimica" }),
  s({ id: "platinado", name: "Platinado", price: 150, duration: 180, category: "quimica", description: "Leva em torno de 3 horas para finalizar." }),
  s({ id: "alisamento", name: "Alisamento / selagem", price: 30, duration: 40, category: "quimica" }),

  // ── Adicionais (somam a qualquer serviço) ──
  s({ id: "lavagem", name: "Lavagem pós-corte", price: 10, duration: 10, category: "extra", addon: true, featured: true, description: "Lava os fiozinhos do corte, com shampoo e finalização." }),
  s({ id: "hidratacao", name: "Hidratação capilar", price: 25, duration: 20, category: "extra", addon: true }),
  s({ id: "sobrancelha", name: "Sobrancelha", price: 10, duration: 10, category: "extra", addon: true }),
  s({ id: "pezinho", name: "Pezinho", price: 10, duration: 10, category: "extra", addon: true }),
  s({ id: "freestyle", name: "Freestyle (risco/desenho)", price: 15, duration: 10, category: "extra", addon: true }),
  s({ id: "pigmentacao", name: "Pigmentação", price: 30, duration: 30, category: "extra", addon: true, description: "Preenchimento de falhas para um visual uniforme." }),
  s({ id: "depilacao-nasal", name: "Depilação nasal", price: 10, duration: 10, category: "extra", addon: true }),
];

export const allServiceIds = seedServices.map((x) => x.id);

/** Perfil vazio de barbeiro novo, já com a agenda padrão. */
export function blankBarber(id: string, name: string): Barber {
  return {
    id,
    name,
    role: "Barbeiro",
    bio: "",
    specialties: [],
    photoURL: null,
    serviceIds: allServiceIds,
    prices: {},
    weekly: defaultWeekly(),
    daysOff: [],
    slotMinutes: DEFAULT_SLOT_MINUTES,
    active: true,
    order: 1,
    access: "barber",
  };
}

/** Equipe de exemplo — usada só no modo demonstração. */
export const seedBarbers: Barber[] = [
  {
    ...blankBarber("gustavo", "Gustavo"),
    role: "Fundador · barbeiro",
    access: "admin",
    bio: "Desde 2012 na cadeira. Degradê no detalhe, navalha firme e o olho de quem também veste a rua.",
    specialties: ["Degradê", "Navalhado", "Visagismo"],
    prices: { degrade: 45, navalhado: 50 },
    order: 1,
  },
  {
    ...blankBarber("lucas", "Lucas Deniz"),
    bio: "Atento aos detalhes e às tendências. Do social ao fade mais marcado, com acabamento limpo.",
    specialties: ["Degradê", "Corte social", "Sobrancelha"],
    order: 2,
  },
  {
    ...blankBarber("mateus", "Mateus Henrique"),
    bio: "Tesoura e máquina em sintonia. Cortes com textura e finalização que dura a semana inteira.",
    specialties: ["Tesoura", "Luzes", "Platinado"],
    prices: { "corte-tesoura": 50 },
    order: 3,
  },
  {
    ...blankBarber("david", "David"),
    nickname: "Dedé",
    bio: "Especialista em barba e pigmentação. Paciência de artesão para cada detalhe.",
    specialties: ["Barba", "Pigmentação", "Freestyle"],
    prices: { barba: 35, "barba-toalha": 40 },
    order: 4,
  },
];
