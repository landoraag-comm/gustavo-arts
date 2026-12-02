"use client";

import { deleteApp, getApp, getApps, initializeApp } from "firebase/app";
import {
  createUserWithEmailAndPassword,
  getAuth,
  inMemoryPersistence,
  initializeAuth,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as fbSignOut,
} from "firebase/auth";
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from "firebase/firestore";
import { firebaseWebConfig } from "@/config/firebase";
import { composeBooking, slugify } from "../booking";
import { blankBarber, seedServices } from "../seed";
import { busyId } from "../time";
import type { Appointment, Barber, BusySlot, Order, Product, Service } from "../types";
import { StockError, composeOrder, orderCode, stockDelta } from "../store";
import { seedProducts } from "../seed-store";
import { SlotTakenError, isStaff, type DataSource, type Profile } from "./types";

export const firebaseConfig = firebaseWebConfig;
export const hasFirebaseConfig = Boolean(firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId);

function fb() {
  const app = getApps().some((a) => a.name === "[DEFAULT]") ? getApp() : initializeApp(firebaseConfig);
  return { auth: getAuth(app), db: getFirestore(app) };
}

const withId = <T,>(id: string, data: unknown) => ({ id, ...(data as object) }) as T;
const strip = <T extends { id: string }>(x: T) => {
  const { id: _id, ...rest } = x;
  void _id;
  return rest;
};

async function loadProfile(uid: string): Promise<Profile | null> {
  const snap = await getDoc(doc(fb().db, "users", uid));
  return snap.exists() ? ({ uid, ...snap.data() } as Profile) : null;
}

function authError(e: unknown): Error {
  const code = (e as { code?: string }).code ?? "";
  if (code.includes("email-already-in-use")) return new Error("Já existe uma conta com esse e-mail.");
  if (code.includes("weak-password")) return new Error("A senha precisa ter pelo menos 6 caracteres.");
  if (code.includes("invalid-email")) return new Error("E-mail inválido.");
  if (code.includes("invalid") || code.includes("wrong") || code.includes("not-found"))
    return new Error("E-mail ou senha incorretos.");
  if (code.includes("operation-not-allowed"))
    return new Error("Ative o login por E-mail/senha no Firebase (Authentication → Método de login).");
  if (code.includes("too-many-requests")) return new Error("Muitas tentativas. Espere um pouco e tente de novo.");
  return e instanceof Error ? e : new Error("Algo deu errado. Tente novamente.");
}

async function uniqueBarberId(base: string) {
  const { db } = fb();
  let id = slugify(base);
  for (let n = 2; (await getDoc(doc(db, "barbers", id))).exists(); n++) id = `${slugify(base)}-${n}`;
  return id;
}

export const firebaseSource: DataSource = {
  mode: "firebase",

  async listBarbers() {
    const snap = await getDocs(query(collection(fb().db, "barbers"), where("active", "==", true)));
    return snap.docs.map((d) => withId<Barber>(d.id, d.data())).sort((a, b) => a.order - b.order);
  },
  async listAllBarbers() {
    const snap = await getDocs(collection(fb().db, "barbers"));
    return snap.docs.map((d) => withId<Barber>(d.id, d.data())).sort((a, b) => a.order - b.order);
  },
  async listServices() {
    const snap = await getDocs(collection(fb().db, "services"));
    return snap.docs.map((d) => withId<Service>(d.id, d.data())).sort((a, b) => a.order - b.order);
  },

  watchBusy(barberId, date, cb) {
    const q = query(collection(fb().db, "busy"), where("barberId", "==", barberId), where("date", "==", date));
    return onSnapshot(q, (s) => cb(s.docs.map((d) => withId<BusySlot>(d.id, d.data()))));
  },

  async createBooking(b, profile) {
    const { db } = fb();
    const bSnap = await getDoc(doc(db, "barbers", b.barberId));
    if (!bSnap.exists()) throw new Error("Barbeiro não encontrado.");
    const barber = withId<Barber>(bSnap.id, bSnap.data());
    const ids = [b.serviceId, ...(b.extraIds ?? [])];
    const svcs = (await Promise.all(ids.map((id) => getDoc(doc(db, "services", id)))))
      .filter((s) => s.exists())
      .map((s) => withId<Service>(s.id, s.data()));
    const base = composeBooking(b, barber, svcs);
    const staff = isStaff(profile);
    const client = profile?.role === "client";
    const ref = doc(collection(db, "appointments"));
    const appt: Appointment = {
      id: ref.id,
      ...base,
      clientUid: client ? profile!.uid : null,
      status: client || staff ? "confirmed" : "pending",
      source: staff ? "painel" : "site",
      createdAt: Date.now(),
    };
    const batch = writeBatch(db);
    batch.set(ref, strip(appt));
    // Criar um "busy" que já existe vira update → as regras recusam → sem conflito de horário.
    appt.slots.forEach((t) =>
      batch.set(doc(db, "busy", busyId(b.barberId, b.date, t)), {
        barberId: b.barberId,
        date: b.date,
        time: t,
        appointmentId: ref.id,
      }),
    );
    try {
      await batch.commit();
    } catch (e) {
      if ((e as { code?: string }).code === "permission-denied") throw new SlotTakenError();
      throw e;
    }
    return appt;
  },

  // ── Primeiro acesso ──
  async isSetupDone() {
    return (await getDoc(doc(fb().db, "config", "main"))).exists();
  },
  async setupOwner({ name, nickname, email, password }) {
    const { auth, db } = fb();
    if (await this.isSetupDone()) throw new Error("A barbearia já foi configurada. Entre com o e-mail do dono.");
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password).catch(async (e) => {
      // conta criada antes pelo console do Firebase: entra com ela
      if ((e as { code?: string }).code === "auth/email-already-in-use")
        return signInWithEmailAndPassword(auth, email.trim(), password).catch((e2) => {
          throw authError(e2);
        });
      throw authError(e);
    });
    const uid = cred.user.uid;
    const barberId = slugify(nickname?.trim() || name.split(" ")[0]);

    const b1 = writeBatch(db);
    b1.set(doc(db, "config", "main"), { ownerUid: uid, createdAt: Date.now() });
    b1.set(doc(db, "users", uid), { role: "admin", name, email: email.trim(), barberId });
    try {
      await b1.commit();
    } catch (e) {
      if ((e as { code?: string }).code === "permission-denied")
        throw new Error("Não foi possível configurar: a barbearia já tem dono ou as regras do Firestore não foram publicadas.");
      throw e;
    }

    const b2 = writeBatch(db);
    b2.set(doc(db, "barbers", barberId), {
      ...strip(blankBarber(barberId, name)),
      nickname: nickname?.trim() || "",
      role: "Barbeiro chefe",
      access: "admin",
      email: email.trim(),
      uid,
    });
    seedServices.forEach((s) => b2.set(doc(db, "services", s.id), strip(s)));
    await b2.commit();
    return { uid, role: "admin", name, email: email.trim(), barberId };
  },

  onAuth(cb) {
    return onAuthStateChanged(fb().auth, async (u) => {
      const p = u ? await loadProfile(u.uid).catch(() => null) : null;
      cb(p && p.role !== "disabled" ? p : null);
    });
  },
  async signIn(email, password) {
    const cred = await signInWithEmailAndPassword(fb().auth, email.trim(), password).catch((e) => {
      throw authError(e);
    });
    const p = await loadProfile(cred.user.uid);
    if (!p) throw new Error("Conta sem perfil cadastrado. Peça para o dono da barbearia te cadastrar.");
    if (p.role === "disabled") {
      await fbSignOut(fb().auth);
      throw new Error("Seu acesso foi desativado pelo dono da barbearia.");
    }
    return p;
  },
  async signUpClient({ name, phone, email, password }) {
    const { auth, db } = fb();
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password).catch((e) => {
      throw authError(e);
    });
    const profile: Profile = { uid: cred.user.uid, role: "client", name, phone, email: email.trim() };
    await setDoc(doc(db, "users", cred.user.uid), { role: "client", name, phone, email: email.trim(), barberId: null });
    return profile;
  },
  async signOut() {
    await fbSignOut(fb().auth);
  },
  async sendPasswordReset(email) {
    await sendPasswordResetEmail(fb().auth, email.trim()).catch((e) => {
      throw authError(e);
    });
  },

  watchMyAppointments(uid, cb) {
    const q = query(collection(fb().db, "appointments"), where("clientUid", "==", uid));
    return onSnapshot(q, (s) => cb(s.docs.map((d) => withId<Appointment>(d.id, d.data()))));
  },
  async cancelMyAppointment(a) {
    await this.setAppointmentStatus(a, "cancelled");
  },

  watchBarberAppointments(barberId, from, to, cb) {
    const q = query(
      collection(fb().db, "appointments"),
      where("barberId", "==", barberId),
      where("date", ">=", from),
      where("date", "<=", to),
    );
    return onSnapshot(q, (s) => cb(s.docs.map((d) => withId<Appointment>(d.id, d.data()))));
  },
  watchBarberBusy(barberId, from, to, cb) {
    const q = query(
      collection(fb().db, "busy"),
      where("barberId", "==", barberId),
      where("date", ">=", from),
      where("date", "<=", to),
    );
    return onSnapshot(q, (s) => cb(s.docs.map((d) => withId<BusySlot>(d.id, d.data()))));
  },
  async setAppointmentStatus(a, status) {
    const { db } = fb();
    const batch = writeBatch(db);
    batch.update(doc(db, "appointments", a.id), { status });
    if (status === "rejected" || status === "cancelled")
      a.slots.forEach((t) => batch.delete(doc(db, "busy", busyId(a.barberId, a.date, t))));
    await batch.commit();
  },
  async toggleBlock(barberId, date, time, blocked) {
    const ref = doc(fb().db, "busy", busyId(barberId, date, time));
    if (blocked) await setDoc(ref, { barberId, date, time, appointmentId: null });
    else await deleteDoc(ref);
  },
  async updateBarber(barberId, patch) {
    const { id: _id, uid: _uid, ...rest } = patch;
    void _id;
    void _uid;
    await updateDoc(doc(fb().db, "barbers", barberId), rest);
  },

  // ── Administrador ──
  watchAllAppointments(from, to, cb) {
    const q = query(collection(fb().db, "appointments"), where("date", ">=", from), where("date", "<=", to));
    return onSnapshot(q, (s) => cb(s.docs.map((d) => withId<Appointment>(d.id, d.data()))));
  },
  watchAllBusy(from, to, cb) {
    const q = query(collection(fb().db, "busy"), where("date", ">=", from), where("date", "<=", to));
    return onSnapshot(q, (s) => cb(s.docs.map((d) => withId<BusySlot>(d.id, d.data()))));
  },
  async createBarber(nb) {
    const { db } = fb();
    // Um segundo "app" do Firebase cria o login sem derrubar a sessão do dono.
    const sec = initializeApp(firebaseConfig, `cadastro-${Date.now()}`);
    let uid: string;
    try {
      const secAuth = initializeAuth(sec, { persistence: inMemoryPersistence });
      const cred = await createUserWithEmailAndPassword(secAuth, nb.email.trim(), nb.password).catch((e) => {
        throw authError(e);
      });
      uid = cred.user.uid;
      await fbSignOut(secAuth);
    } finally {
      await deleteApp(sec).catch(() => {});
    }
    const id = await uniqueBarberId(nb.nickname?.trim() || nb.name.split(" ")[0]);
    const all = await this.listAllBarbers();
    const barber: Barber = {
      ...blankBarber(id, nb.name.trim()),
      nickname: nb.nickname?.trim() ?? "",
      role: nb.role.trim() || "Barbeiro",
      bio: nb.bio.trim(),
      specialties: nb.specialties,
      photoURL: nb.photoURL ?? null,
      serviceIds: nb.serviceIds,
      access: nb.access,
      email: nb.email.trim(),
      order: all.reduce((m, b) => Math.max(m, b.order), 0) + 1,
      uid,
    };
    const batch = writeBatch(db);
    batch.set(doc(db, "barbers", id), strip(barber));
    batch.set(doc(db, "users", uid), { role: nb.access, name: barber.name, email: barber.email, barberId: id });
    await batch.commit();
    return barber;
  },
  async setBarberAccess(barber, access, active) {
    const { db } = fb();
    const batch = writeBatch(db);
    batch.update(doc(db, "barbers", barber.id), { access, active });
    if (barber.uid) batch.update(doc(db, "users", barber.uid), { role: active ? access : "disabled" });
    await batch.commit();
  },
  async saveService(s) {
    await setDoc(doc(fb().db, "services", s.id), strip(s));
  },
  async deleteService(id) {
    await deleteDoc(doc(fb().db, "services", id));
  },

  async ensureDefaults() {
    const { db } = fb();
    const cref = doc(db, "config", "main");
    const cfg = await getDoc(cref);
    if (!cfg.exists()) return false;
    const c = cfg.data() as { servicesSeeded?: boolean; storeSeeded?: boolean };
    let created = false;
    const patch: Record<string, boolean> = {};
    if (!c.servicesSeeded) {
      if ((await getDocs(collection(db, "services"))).empty) {
        const b = writeBatch(db);
        seedServices.forEach((x) => b.set(doc(db, "services", x.id), strip(x)));
        await b.commit();
        created = true;
      }
      patch.servicesSeeded = true;
    }
    if (!c.storeSeeded) {
      if ((await getDocs(collection(db, "products"))).empty) {
        const b = writeBatch(db);
        const now = Date.now();
        seedProducts.forEach((x, i) => b.set(doc(db, "products", x.id), strip({ ...x, createdAt: now + i })));
        await b.commit();
        created = true;
      }
      patch.storeSeeded = true;
    }
    if (Object.keys(patch).length) await updateDoc(cref, patch);
    return created;
  },

  // ── Loja ──
  async listProducts() {
    const snap = await getDocs(query(collection(fb().db, "products"), where("active", "==", true)));
    return snap.docs.map((d) => withId<Product>(d.id, d.data())).sort((a, b) => a.order - b.order);
  },
  async listAllProducts() {
    const snap = await getDocs(collection(fb().db, "products"));
    return snap.docs.map((d) => withId<Product>(d.id, d.data())).sort((a, b) => a.order - b.order);
  },
  async saveProduct(p) {
    await setDoc(doc(fb().db, "products", p.id), strip(p));
  },
  async deleteProduct(id) {
    await deleteDoc(doc(fb().db, "products", id));
  },
  async createOrder(no, profile) {
    const { db } = fb();
    const ids = [...new Set(no.items.map((i) => i.productId))];
    const products = (await Promise.all(ids.map((id) => getDoc(doc(db, "products", id)))))
      .filter((s) => s.exists())
      .map((s) => withId<Product>(s.id, s.data()));
    const base = composeOrder(no, products);
    const ref = doc(collection(db, "orders"));
    const now = Date.now();
    const order: Order = {
      id: ref.id,
      code: orderCode(ref.id),
      ...base,
      clientUid: profile?.role === "client" ? profile.uid : null,
      status: "novo",
      stockApplied: false,
      createdAt: now,
      updatedAt: now,
    };
    await setDoc(ref, strip(order));
    return order;
  },
  watchMyOrders(uid, cb) {
    const q = query(collection(fb().db, "orders"), where("clientUid", "==", uid));
    return onSnapshot(q, (s) => cb(s.docs.map((d) => withId<Order>(d.id, d.data()))));
  },
  async cancelMyOrder(o) {
    if (o.status !== "novo") throw new Error("Esse pedido já foi confirmado pela loja. Fale com a gente no WhatsApp.");
    await updateDoc(doc(fb().db, "orders", o.id), { status: "cancelado", updatedAt: Date.now() });
  },
  watchOrders(cb) {
    return onSnapshot(collection(fb().db, "orders"), (s) => cb(s.docs.map((d) => withId<Order>(d.id, d.data()))));
  },
  async setOrderStatus(o, status) {
    const { db } = fb();
    const oref = doc(db, "orders", o.id);
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(oref);
      if (!snap.exists()) throw new Error("Pedido não encontrado.");
      const cur = withId<Order>(snap.id, snap.data());
      const delta = stockDelta(cur, status);
      if (delta) {
        const pids = [...new Set(cur.items.map((i) => i.productId))];
        const prods = await Promise.all(pids.map((id) => tx.get(doc(db, "products", id))));
        const stock: Record<string, Record<string, number>> = {};
        prods.forEach((p) => p.exists() && (stock[p.id] = { ...((p.data() as Product).stock ?? {}) }));
        for (const it of cur.items) {
          const st = stock[it.productId];
          if (!st) continue; // produto apagado: só muda o status
          const next = (st[it.size] ?? 0) + delta * it.qty;
          if (next < 0) throw new StockError(`Sem estoque de ${it.name} (${it.size}) para confirmar. Ajuste o estoque em Produtos.`);
          st[it.size] = next;
        }
        Object.entries(stock).forEach(([id, st]) => tx.update(doc(db, "products", id), { stock: st }));
      }
      tx.update(oref, { status, stockApplied: delta ? delta < 0 : cur.stockApplied, updatedAt: Date.now() });
    });
  },
};
