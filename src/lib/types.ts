/** Dia da semana: 0 = domingo … 6 = sábado (igual a Date.getDay()). */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface DaySchedule {
  open: boolean;
  /** "HH:mm" */
  start: string;
  end: string;
  /** Intervalo opcional (almoço etc.). */
  breakStart?: string | null;
  breakEnd?: string | null;
}

export interface Barber {
  id: string;
  name: string;
  nickname?: string;
  role: string;
  bio: string;
  specialties: string[];
  /** Link ou foto enviada (data URL JPEG comprimida). */
  photoURL?: string | null;
  /** Serviços que o barbeiro faz (ids). */
  serviceIds: string[];
  /** Preço próprio do barbeiro por serviço. Se não tiver, vale o preço base do catálogo. */
  prices?: Record<string, number>;
  weekly: Record<Weekday, DaySchedule>;
  /** Datas de folga "yyyy-MM-dd". */
  daysOff: string[];
  /** De quantos em quantos minutos começam os horários (padrão 60). */
  slotMinutes?: number;
  active: boolean;
  order: number;
  /** uid do Firebase Auth do barbeiro. */
  uid?: string | null;
  /** E-mail de login (só para o administrativo). */
  email?: string | null;
  /** Permissão no painel. */
  access?: "barber" | "admin";
}

export type ServiceCategory = "corte" | "barba" | "combo" | "quimica" | "extra";

export interface Service {
  id: string;
  name: string;
  description?: string;
  /** Preço base (cada barbeiro pode ter o seu). */
  price: number;
  /** minutos */
  duration: number;
  category: ServiceCategory;
  featured?: boolean;
  /** Adicional: pode ser somado a outro serviço no agendamento (ex.: lavagem pós-corte). */
  addon?: boolean;
  /** Foto do corte/serviço (link ou foto enviada pelo dono). Sem foto, usa a foto padrão do tipo. */
  image?: string | null;
  order: number;
}

export type AppointmentStatus = "pending" | "confirmed" | "rejected" | "cancelled" | "done" | "noshow";

export interface ApptExtra {
  id: string;
  name: string;
  price: number;
  duration: number;
}

/** Dados privados — só o barbeiro (e o próprio cliente logado) leem. */
export interface Appointment {
  id: string;
  barberId: string;
  serviceId: string;
  /** Nome do serviço principal + adicionais. */
  serviceName: string;
  /** Valor total (serviço + adicionais), já com o preço do barbeiro. */
  price: number;
  /** Duração total em minutos. */
  duration: number;
  extras?: ApptExtra[];
  /** "yyyy-MM-dd" */
  date: string;
  /** "HH:mm" */
  time: string;
  /** Blocos ocupados ("HH:mm") — derivado da duração. */
  slots: string[];
  clientName: string;
  clientPhone: string;
  clientUid?: string | null;
  notes?: string;
  status: AppointmentStatus;
  /** "site" (cliente) ou "painel" (lançado pelo barbeiro). */
  source?: "site" | "painel";
  createdAt: number;
}

/**
 * Marca pública de horário ocupado. NÃO contém dados do cliente.
 * id = `${barberId}_${date}_${HHmm}` → impede dois agendamentos no mesmo bloco.
 */
export interface BusySlot {
  id: string;
  barberId: string;
  date: string;
  time: string;
  /** Agendamento que ocupa o bloco, ou null para bloqueio manual do barbeiro. */
  appointmentId: string | null;
}

export interface NewBooking {
  barberId: string;
  serviceId: string;
  extraIds?: string[];
  date: string;
  time: string;
  clientName: string;
  clientPhone: string;
  notes?: string;
}

export interface NewBarber {
  name: string;
  nickname?: string;
  role: string;
  bio: string;
  specialties: string[];
  photoURL?: string | null;
  email: string;
  password: string;
  access: "barber" | "admin";
  serviceIds: string[];
}
