import { addDays, differenceInCalendarDays, endOfMonth, startOfMonth, startOfWeek, subMonths } from "date-fns";
import { dateKey, parseKey, toMin, workingSlots } from "./time";
import type { Appointment, Barber } from "./types";

export type PeriodId = "hoje" | "semana" | "7d" | "mes" | "30d" | "mespassado" | "90d";

export const PERIODS: { id: PeriodId; label: string }[] = [
  { id: "hoje", label: "Hoje" },
  { id: "semana", label: "Esta semana" },
  { id: "7d", label: "7 dias" },
  { id: "mes", label: "Este mês" },
  { id: "30d", label: "30 dias" },
  { id: "mespassado", label: "Mês passado" },
  { id: "90d", label: "90 dias" },
];

/** Quantos dias para trás o administrativo carrega (cobre "90 dias" + o período anterior de "mês passado"). */
export const HISTORY_DAYS = 100;

export interface Range {
  from: string;
  to: string;
}

export function periodRange(p: PeriodId, now = new Date()): Range {
  const t = dateKey(now);
  switch (p) {
    case "hoje":
      return { from: t, to: t };
    case "semana":
      return { from: dateKey(startOfWeek(now, { weekStartsOn: 1 })), to: dateKey(addDays(startOfWeek(now, { weekStartsOn: 1 }), 6)) };
    case "7d":
      return { from: dateKey(addDays(now, -6)), to: t };
    case "mes":
      return { from: dateKey(startOfMonth(now)), to: dateKey(endOfMonth(now)) };
    case "30d":
      return { from: dateKey(addDays(now, -29)), to: t };
    case "mespassado": {
      const m = subMonths(now, 1);
      return { from: dateKey(startOfMonth(m)), to: dateKey(endOfMonth(m)) };
    }
    case "90d":
      return { from: dateKey(addDays(now, -89)), to: t };
  }
}

/** Período anterior, do mesmo tamanho (para a comparação "vs. antes"). */
export function previousRange(r: Range): Range {
  const n = differenceInCalendarDays(parseKey(r.to), parseKey(r.from)) + 1;
  return { from: dateKey(addDays(parseKey(r.from), -n)), to: dateKey(addDays(parseKey(r.from), -1)) };
}

export const daysIn = (r: Range) => {
  const n = differenceInCalendarDays(parseKey(r.to), parseKey(r.from)) + 1;
  return Array.from({ length: n }, (_, i) => dateKey(addDays(parseKey(r.from), i)));
};

const inRange = (a: Appointment, r: Range) => a.date >= r.from && a.date <= r.to;

/** Atendido: marcado como concluído, ou confirmado cujo horário já terminou. */
export function isServed(a: Appointment, now = new Date()) {
  if (a.status === "done") return true;
  if (a.status !== "confirmed") return false;
  const t = dateKey(now);
  if (a.date < t) return true;
  return a.date === t && toMin(a.time) + a.duration <= now.getHours() * 60 + now.getMinutes();
}
/** Ainda vai acontecer (confirmado ou aguardando). */
export const isUpcoming = (a: Appointment, now = new Date()) =>
  (a.status === "confirmed" || a.status === "pending") && !isServed(a, now) && a.date >= dateKey(now);

export interface Summary {
  served: number;
  revenue: number;
  ticket: number;
  upcoming: number;
  pending: number;
  noshow: number;
  cancelled: number;
  clients: number;
}

export function summarize(appts: Appointment[], r: Range, now = new Date()): Summary {
  const list = appts.filter((a) => inRange(a, r));
  const served = list.filter((a) => isServed(a, now));
  const revenue = served.reduce((s, a) => s + a.price, 0);
  return {
    served: served.length,
    revenue,
    ticket: served.length ? revenue / served.length : 0,
    upcoming: list.filter((a) => isUpcoming(a, now)).length,
    pending: list.filter((a) => a.status === "pending" && isUpcoming(a, now)).length,
    noshow: list.filter((a) => a.status === "noshow").length,
    cancelled: list.filter((a) => a.status === "cancelled" || a.status === "rejected").length,
    clients: new Set(served.map(clientKey)).size,
  };
}

export const clientKey = (a: Pick<Appointment, "clientPhone" | "clientName">) =>
  a.clientPhone.replace(/\D/g, "") || a.clientName.trim().toLowerCase();

/** Ocupação: blocos com cliente ÷ blocos de trabalho no período (até hoje). */
export function occupancy(barber: Barber, appts: Appointment[], r: Range, now = new Date()) {
  const today = dateKey(now);
  const days = daysIn(r).filter((d) => d <= today);
  const total = days.reduce((s, d) => s + workingSlots(barber, d).length, 0);
  if (!total) return null;
  const used = appts
    .filter((a) => a.barberId === barber.id && days.includes(a.date) && (isServed(a, now) || a.status === "noshow" || isUpcoming(a, now)))
    .reduce((s, a) => s + a.slots.length, 0);
  return Math.min(1, used / total);
}

/** Cores categóricas (ordem fixa, validadas para fundo escuro e daltonismo). A cor segue o barbeiro, não a posição no ranking. */
/** As cores reais ficam em globals.css (--series-1…8), com uma versão para o tema escuro e outra para o claro. */
export const SERIES = Array.from({ length: 8 }, (_, i) => `var(--series-${i + 1})`);
export const colorOf = (barberId: string, team: Barber[]) => {
  const i = [...team].sort((a, b) => a.order - b.order).findIndex((b) => b.id === barberId);
  return SERIES[(i < 0 ? 0 : i) % SERIES.length];
};
