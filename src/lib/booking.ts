import { priceFor, slotRange, stepOf } from "./time";
import type { Appointment, Barber, NewBooking, Service } from "./types";

/** Monta os dados do agendamento: serviço + adicionais, com o preço do barbeiro. */
export function composeBooking(
  b: NewBooking,
  barber: Barber,
  services: Service[],
): Omit<Appointment, "id" | "status" | "clientUid" | "createdAt" | "source"> {
  const main = services.find((s) => s.id === b.serviceId);
  if (!main) throw new Error("Serviço não encontrado.");
  const extras = (b.extraIds ?? [])
    .map((id) => services.find((s) => s.id === id))
    .filter((s): s is Service => !!s && s.id !== main.id)
    .map((s) => ({ id: s.id, name: s.name, price: priceFor(barber, s), duration: s.duration }));
  const duration = main.duration + extras.reduce((t, e) => t + e.duration, 0);
  const price = priceFor(barber, main) + extras.reduce((t, e) => t + e.price, 0);
  return {
    barberId: b.barberId,
    serviceId: main.id,
    serviceName: [main.name, ...extras.map((e) => e.name)].join(" + "),
    price,
    duration,
    extras,
    date: b.date,
    time: b.time,
    slots: slotRange(b.time, duration, stepOf(barber)),
    clientName: b.clientName,
    clientPhone: b.clientPhone,
    notes: b.notes ?? "",
  };
}

/** Transforma um nome em id de documento ("Zé Carlos" → "ze-carlos"). */
export const slugify = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "barbeiro";
