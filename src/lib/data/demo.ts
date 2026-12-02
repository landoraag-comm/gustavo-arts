"use client";

import { addDays } from "date-fns";
import { composeBooking, slugify } from "../booking";
import { blankBarber, seedBarbers, seedServices } from "../seed";
import { busyId, dateKey, workingSlots } from "../time";
import type { Appointment, AppointmentStatus, Barber, BusySlot, Order, OrderStatus, Product, Service } from "../types";
import { seedProducts } from "../seed-store";
import { StockError, composeOrder, orderCode, stockDelta } from "../store";
import { SlotTakenError, isStaff, type DataSource, type Profile } from "./types";

/**
 * Modo demonstração: tudo fica no localStorage deste navegador.
 * Dono (administrador): gustavo@gustavoarts.demo · barbeiros: lucas@, mateus@, david@ — senha "gustavo".
 */

const KEY = "gustavoarts-demo-v1";
const DEMO_PASSWORD = "gustavo";
const DEMO_DOMAIN = "gustavoarts.demo";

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
  products: Product[];
  orders: Order[];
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
    email: `${b.id}@${DEMO_DOMAIN}`,
    password: DEMO_PASSWORD,
    profile: {
      uid: `barber-${b.id}`,
      role: b.access === "admin" ? "admin" : "barber",
      name: b.name,
      email: `${b.id}@${DEMO_DOMAIN}`,
      barberId: b.id,
    },
  }));
  barbers.forEach((b) => {
    b.uid = `barber-${b.id}`;
    b.email = `${b.id}@${DEMO_DOMAIN}`;
  });
  const products = structuredClone(seedProducts);
  return { barbers, services, appointments, busy, accounts, session: null, products, orders: seedOrders(products, clients, r) };
}

/** Pedidos de exemplo dos últimos 60 dias, para o painel de vendas não abrir vazio. */
function seedOrders(products: Product[], clients: { name: string; phone: string }[], r: () => number): Order[] {
  const out: Order[] = [];
  const now = Date.now();
  const weights = products.map((p) => (p.featured ? 3 : 1));
  const pick = () => {
    let x = r() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < products.length; i++) if ((x -= weights[i]) <= 0) return products[i];
    return products[0];
  };
  for (let day = 60; day >= 0; day--) {
    const n = Math.floor(r() * (day < 7 ? 3 : 2.4));
    for (let k = 0; k < n; k++) {
      const c = clients[Math.floor(r() * clients.length)];
      const lines = 1 + Math.floor(r() * 2.2);
      const items = Array.from({ length: lines }, () => {
        const p = pick();
        return { productId: p.id, name: p.name, size: p.sizes[Math.floor(r() * p.sizes.length)], qty: r() < 0.85 ? 1 : 2, price: p.price, category: p.category };
      });
      const subtotal = Math.round(items.reduce((a, i) => a + i.price * i.qty, 0) * 100) / 100;
      const entrega = r() < 0.3;
      const fee = entrega && subtotal < 250 ? 10 : 0;
      const created = now - day * 86_400_000 - Math.floor(r() * 9) * 3_600_000;
      const roll = r();
      const status: OrderStatus = day > 2 ? (roll < 0.88 ? "concluido" : "cancelado") : day > 0 ? (roll < 0.5 ? "pronto" : "confirmado") : roll < 0.7 ? "novo" : "confirmado";
      const id = uid();
      out.push({
        id,
        code: orderCode(id),
        items,
        subtotal,
        deliveryFee: fee,
        total: subtotal + fee,
        customerName: c.name,
        customerPhone: c.phone,
        customerEmail: null,
        clientUid: null,
        fulfillment: entrega ? "entrega" : "retirada",
        address: entrega ? "Rua das Flores, 120 — Centro" : null,
        payment: (["pix", "pix", "cartao", "dinheiro"] as const)[Math.floor(r() * 4)],
        notes: null,
        status,
        stockApplied: status !== "novo" && status !== "cancelado",
        createdAt: created,
        updatedAt: created,
      });
    }
  }
  return out;
}

function load(): Store {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      cache = JSON.parse(raw) as Store;
      cache.products ??= structuredClone(seedProducts);
      cache.orders ??= [];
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

  async ensureDefaults() {
    return false;
  },

  // ── Loja ──
  async listProducts() {
    return clone(load().products.filter((p) => p.active).sort((a, b) => a.order - b.order));
  },
  async listAllProducts() {
    return clone([...load().products].sort((a, b) => a.order - b.order));
  },
  async saveProduct(p) {
    const s = load();
    const i = s.products.findIndex((x) => x.id === p.id);
    if (i >= 0) s.products[i] = clone(p);
    else s.products.push(clone(p));
    save();
  },
  async deleteProduct(id) {
    const s = load();
    s.products = s.products.filter((x) => x.id !== id);
    save();
  },
  async createOrder(no, profile) {
    await sleep(700);
    const s = load();
    const base = composeOrder(no, s.products);
    const id = uid();
    const now = Date.now();
    const order: Order = {
      id,
      code: orderCode(id),
      ...base,
      clientUid: profile?.role === "client" ? profile.uid : null,
      status: "novo",
      stockApplied: false,
      createdAt: now,
      updatedAt: now,
    };
    s.orders.push(order);
    save();
    return clone(order);
  },
  watchMyOrders(u, cb) {
    return subscribe(() => cb(clone(load().orders.filter((o) => o.clientUid === u))));
  },
  async cancelMyOrder(o) {
    if (o.status !== "novo") throw new Error("Esse pedido já foi confirmado pela loja. Fale com a gente no WhatsApp.");
    await this.setOrderStatus(o, "cancelado");
  },
  watchOrders(cb) {
    return subscribe(() => cb(clone(load().orders)));
  },
  async setOrderStatus(o, status) {
    const s = load();
    const cur = s.orders.find((x) => x.id === o.id);
    if (!cur) return;
    const delta = stockDelta(cur, status);
    if (delta) {
      for (const it of cur.items) {
        const p = s.products.find((x) => x.id === it.productId);
        if (p && (p.stock[it.size] ?? 0) + delta * it.qty < 0)
          throw new StockError(`Sem estoque de ${it.name} (${it.size}) para confirmar. Ajuste o estoque em Produtos.`);
      }
      for (const it of cur.items) {
        const p = s.products.find((x) => x.id === it.productId);
        if (p) p.stock[it.size] = (p.stock[it.size] ?? 0) + delta * it.qty;
      }
      cur.stockApplied = delta < 0;
    }
    cur.status = status;
    cur.updatedAt = Date.now();
    save();
  },
};

export function resetDemo() {
  cache = seedStore();
  save();
}
