"use client";

import { addDays } from "date-fns";
import { composeBooking, slugify } from "../booking";
import { blankBarber, seedBarbers, seedServices } from "../seed";
import { busyId, dateKey, workingSlots } from "../time";
import type { Appointment, AppointmentStatus, Barber, BusySlot, Service } from "../types";
import { SlotTakenError, isStaff, type DataSource, type Profile } from "./types";

/**
 * Modo demonstração: tudo fica no localStorage deste navegador.
 * Dono (administrador): marcos@mbstyle.demo · barbeiros: lucas@, mateus@, david@ — senha "mbstyle".
 */

const KEY = "mbstyle-demo-v2";
const DEMO_PASSWORD = "mbstyle";

interface Account {
  uid: string;
  email: string;
  password: string;
  profile: Profile;
}
interface Store {
  barbers: Barber[];
  services: Service[];
  appointments: Appointment[];
  busy: BusySlot[];
  accounts: Account[];
  session: string | null;
}

const listeners = new Set<() => void>();
let cache: Store | null = null;

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

const firstNames = ["Gabriel", "Rafael", "João", "Pedro", "Arthur", "Enzo", "Miguel", "Bruno", "Caio", "Vitor", "Heitor", "Davi", "Lucas", "Matheus", "Thiago", "Felipe"];
const lastNames = ["Silva", "Souza", "Oliveira", "Lima", "Almeida", "Rocha", "Prado", "Moraes", "Camargo", "Ribeiro"];

function rand(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function seedStore(): Store {
  const barbers = structuredClone(seedBarbers);
  const services = structuredClone(seedServices);
  const appointments: Appointment[] = [];
  const busy: BusySlot[] = [];
  const r = rand(42);
  const today = new Date();
  const todayKey = dateKey(today);
  const nowMin = today.getHours() * 60 + today.getMinutes();

  // carteira de clientes fixa, para aparecerem clientes que voltam
  const clients = Array.from({ length: 70 }, () => ({
    name: `${firstNames[Math.floor(r() * firstNames.length)]} ${lastNames[Math.floor(r() * lastNames.length)]}`,
    phone: `(15) 9${Math.floor(1000 + r() * 8999)}-${Math.floor(1000 + r() * 8999)}`,
  }));
  const main = services.filter((s) => !s.addon);
  const popular = ["corte", "degrade", "degrade", "navalhado", "corte-barba", "corte-barba", "barba", "barba-toalha", "corte-barba-sobrancelha", "corte-infantil", "degrade-barba"];

  barbers.forEach((b, bi) => {
    const skill = [0.62, 0.5, 0.42, 0.55][bi] ?? 0.45;
    for (let day = -95; day < 14; day++) {
      const key = dateKey(addDays(today, day));
      const slots = workingSlots(b, key);
      slots.forEach((time) => {
        if (busy.some((x) => x.barberId === b.id && x.date === key && x.time === time)) return;
        const density = day < 0 ? skill : day < 2 ? 0.5 : day < 6 ? 0.32 : 0.14;
        if (r() > density) return;
        const svcId = r() < 0.85 ? popular[Math.floor(r() * popular.length)] : main[Math.floor(r() * main.length)].id;
        if (!b.serviceIds.includes(svcId)) return;
        const extraIds = r() < 0.25 ? ["lavagem"] : r() < 0.08 ? ["sobrancelha"] : [];
        const c = clients[Math.floor(r() * clients.length)];
        const base = composeBooking(
          { barberId: b.id, serviceId: svcId, extraIds, date: key, time, clientName: c.name, clientPhone: c.phone },
          b,
          services,
        );
        base.slots = base.slots.filter((t) => slots.includes(t));
        if (base.slots.some((t) => busy.some((x) => x.barberId === b.id && x.date === key && x.time === t))) return;
        const past = key < todayKey || (key === todayKey && parseInt(time) * 60 < nowMin - 60);
        const roll = r();
        let status: AppointmentStatus;
        if (past) status = roll < 0.84 ? "done" : roll < 0.92 ? "cancelled" : "noshow";
        else status = r() < 0.18 && day > 0 ? "pending" : "confirmed";
        const id = uid();
        appointments.push({
          id,
          ...base,
          clientUid: null,
          status,
          source: r() < 0.8 ? "site" : "painel",
          createdAt: addDays(today, day - 2).getTime(),
        });
        if (status !== "cancelled")
          base.slots.forEach((t) => busy.push({ id: busyId(b.id, key, t), barberId: b.id, date: key, time: t, appointmentId: id }));
      });
    }
  });
  const accounts: Account[] = barbers.map((b) => ({
    uid: `barber-${b.id}`,
    email: `${b.id}@mbstyle.demo`,
    password: DEMO_PASSWORD,
    profile: {
      uid: `barber-${b.id}`,
      role: b.access === "admin" ? "admin" : "barber",
      name: b.name,
      email: `${b.id}@mbstyle.demo`,
      barberId: b.id,
    },
  }));
  barbers.forEach((b) => {
    b.uid = `barber-${b.id}`;
    b.email = `${b.id}@mbstyle.demo`;
  });
  return { barbers, services, appointments, busy, accounts, session: null };
}

function load(): Store {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      cache = JSON.parse(raw) as Store;
      return cache;
    }
  } catch {
    /* sem storage: segue em memória */
  }
  cache = seedStore();
  save();
  return cache;
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  fn();
  return () => {
    listeners.delete(fn);
  };
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const clone = <T,>(x: T) => structuredClone(x);

export const demoSource: DataSource = {
  mode: "demo",

  async listBarbers() {
    return clone(load().barbers.filter((b) => b.active).sort((a, b) => a.order - b.order));
  },
  async listAllBarbers() {
    return clone([...load().barbers].sort((a, b) => a.order - b.order));
  },
  async listServices() {
    return clone([...load().services].sort((a, b) => a.order - b.order));
  },

  watchBusy(barberId, date, cb) {
    return subscribe(() => cb(load().busy.filter((b) => b.barberId === barberId && b.date === date)));
  },

  async createBooking(b, profile) {
    await sleep(700);
    const s = load();
    const barber = s.barbers.find((x) => x.id === b.barberId)!;
    const base = composeBooking(b, barber, s.services);
    if (base.slots.some((t) => s.busy.some((x) => x.id === busyId(b.barberId, b.date, t)))) throw new SlotTakenError();
    const staff = isStaff(profile);
    const client = profile?.role === "client";
    const appt: Appointment = {
      id: uid(),
      ...base,
      clientUid: client ? profile!.uid : null,
      status: client || staff ? "confirmed" : "pending",
      source: staff ? "painel" : "site",
      createdAt: Date.now(),
    };
    s.appointments.push(appt);
    appt.slots.forEach((t) =>
      s.busy.push({ id: busyId(b.barberId, b.date, t), barberId: b.barberId, date: b.date, time: t, appointmentId: appt.id }),
    );
    save();
    return appt;
  },

  async isSetupDone() {
    return true;
  },
  async setupOwner() {
    throw new Error("No modo demonstração a barbearia já vem configurada.");
  },

  onAuth(cb) {
    return subscribe(() => {
      const s = load();
      const p = s.accounts.find((a) => a.uid === s.session)?.profile ?? null;
      cb(p && p.role !== "disabled" ? { ...p } : null);
    });
  },
  async signIn(email, password) {
    await sleep(400);
    const s = load();
    const acc = s.accounts.find((a) => a.email.toLowerCase() === email.trim().toLowerCase());
    if (!acc || acc.password !== password) throw new Error("E-mail ou senha incorretos.");
    if (acc.profile.role === "disabled") throw new Error("Seu acesso foi desativado pelo dono da barbearia.");
    s.session = acc.uid;
    save();
    return acc.profile;
  },
  async signUpClient({ name, phone, email, password }) {
    await sleep(500);
    const s = load();
    if (s.accounts.some((a) => a.email.toLowerCase() === email.trim().toLowerCase()))
      throw new Error("Já existe uma conta com esse e-mail.");
    const id = uid();
    const profile: Profile = { uid: id, role: "client", name, phone, email };
    s.accounts.push({ uid: id, email: email.trim(), password, profile });
    s.session = id;
    save();
    return profile;
  },
  async signOut() {
    load().session = null;
    save();
  },
  async sendPasswordReset() {
    await sleep(400);
  },

  watchMyAppointments(u, cb) {
    return subscribe(() => cb(clone(load().appointments.filter((a) => a.clientUid === u))));
  },
  async cancelMyAppointment(a) {
    await this.setAppointmentStatus(a, "cancelled");
  },

  watchBarberAppointments(barberId, from, to, cb) {
    return subscribe(() =>
      cb(clone(load().appointments.filter((a) => a.barberId === barberId && a.date >= from && a.date <= to))),
    );
  },
  watchBarberBusy(barberId, from, to, cb) {
    return subscribe(() => cb(load().busy.filter((b) => b.barberId === barberId && b.date >= from && b.date <= to)));
  },
  async setAppointmentStatus(a, status) {
    const s = load();
    const ap = s.appointments.find((x) => x.id === a.id);
    if (!ap) return;
    ap.status = status;
    if (status === "rejected" || status === "cancelled") s.busy = s.busy.filter((b) => b.appointmentId !== a.id);
    save();
  },
  async toggleBlock(barberId, date, time, blocked) {
    const s = load();
    const id = busyId(barberId, date, time);
    if (blocked) {
      if (!s.busy.some((b) => b.id === id)) s.busy.push({ id, barberId, date, time, appointmentId: null });
    } else {
      s.busy = s.busy.filter((b) => !(b.id === id && b.appointmentId === null));
    }
    save();
  },
  async updateBarber(barberId, patch) {
    const s = load();
    const b = s.barbers.find((x) => x.id === barberId);
    if (b) Object.assign(b, clone(patch));
    save();
  },

  watchAllAppointments(from, to, cb) {
    return subscribe(() => cb(clone(load().appointments.filter((a) => a.date >= from && a.date <= to))));
  },
  watchAllBusy(from, to, cb) {
    return subscribe(() => cb(load().busy.filter((b) => b.date >= from && b.date <= to)));
  },
  async createBarber(nb) {
    await sleep(600);
    const s = load();
    const email = nb.email.trim().toLowerCase();
    if (s.accounts.some((a) => a.email.toLowerCase() === email)) throw new Error("Já existe uma conta com esse e-mail.");
    if (nb.password.length < 6) throw new Error("A senha precisa ter pelo menos 6 caracteres.");
    let id = slugify(nb.nickname?.trim() || nb.name.split(" ")[0]);
    for (let n = 2; s.barbers.some((b) => b.id === id); n++) id = `${slugify(nb.nickname?.trim() || nb.name.split(" ")[0])}-${n}`;
    const u = `barber-${id}`;
    const barber: Barber = {
      ...blankBarber(id, nb.name.trim()),
      nickname: nb.nickname?.trim() ?? "",
      role: nb.role.trim() || "Barbeiro",
      bio: nb.bio.trim(),
      specialties: nb.specialties,
      photoURL: nb.photoURL ?? null,
      serviceIds: nb.serviceIds,
      access: nb.access,
      email,
      order: s.barbers.reduce((m, b) => Math.max(m, b.order), 0) + 1,
      uid: u,
    };
    s.barbers.push(barber);
    s.accounts.push({ uid: u, email, password: nb.password, profile: { uid: u, role: nb.access, name: barber.name, email, barberId: id } });
    save();
    return clone(barber);
  },
  async setBarberAccess(barber, access, active) {
    const s = load();
    const b = s.barbers.find((x) => x.id === barber.id);
    if (b) Object.assign(b, { access, active });
    const acc = s.accounts.find((a) => a.uid === barber.uid);
    if (acc) acc.profile.role = active ? access : "disabled";
    save();
  },
  async saveService(svc) {
    const s = load();
    const i = s.services.findIndex((x) => x.id === svc.id);
    if (i >= 0) s.services[i] = clone(svc);
    else s.services.push(clone(svc));
    save();
  },
  async deleteService(id) {
    const s = load();
    s.services = s.services.filter((x) => x.id !== id);
    save();
  },
};

export function resetDemo() {
  cache = seedStore();
  save();
}
