import type {
  Appointment,
  AppointmentStatus,
  Barber,
  BusySlot,
  NewBarber,
  NewBooking,
  NewOrder,
  Order,
  OrderStatus,
  Product,
  Service,
} from "../types";

export type Role = "client" | "barber" | "admin" | "disabled";

export interface Profile {
  uid: string;
  role: Role;
  name: string;
  phone?: string;
  email?: string;
  /** Preenchido quando role = barber/admin. */
  barberId?: string | null;
}

export type Unsubscribe = () => void;

/**
 * Camada de dados do site. Há duas implementações:
 * - `demo`: tudo no navegador (localStorage), para ver o site funcionando sem backend;
 * - `firebase`: Firestore + Auth, ativada automaticamente quando a configuração existe.
 */
export interface DataSource {
  mode: "demo" | "firebase";

  /** Barbeiros ativos (site público). */
  listBarbers(): Promise<Barber[]>;
  /** Todos os barbeiros, inclusive desativados (administrativo). */
  listAllBarbers(): Promise<Barber[]>;
  listServices(): Promise<Service[]>;

  /** Ocupação pública (sem dados de cliente) de um barbeiro em um dia. */
  watchBusy(barberId: string, date: string, cb: (slots: BusySlot[]) => void): Unsubscribe;

  /**
   * Cria um agendamento. Visitante → "pending" (barbeiro aprova).
   * Cliente logado ou barbeiro lançando pelo painel → "confirmed" na hora.
   */
  createBooking(b: NewBooking, profile: Profile | null): Promise<Appointment>;

  // ── Primeiro acesso (cria o dono e o catálogo) ──
  isSetupDone(): Promise<boolean>;
  setupOwner(d: { name: string; nickname?: string; email: string; password: string }): Promise<Profile>;

  // ── Autenticação (clientes e barbeiros usam o mesmo login) ──
  onAuth(cb: (p: Profile | null) => void): Unsubscribe;
  signIn(email: string, password: string): Promise<Profile>;
  signUpClient(data: { name: string; phone: string; email: string; password: string }): Promise<Profile>;
  signOut(): Promise<void>;
  sendPasswordReset(email: string): Promise<void>;

  // ── Cliente logado ──
  watchMyAppointments(uid: string, cb: (a: Appointment[]) => void): Unsubscribe;
  cancelMyAppointment(a: Appointment): Promise<void>;

  // ── Barbeiro ──
  watchBarberAppointments(barberId: string, from: string, to: string, cb: (a: Appointment[]) => void): Unsubscribe;
  watchBarberBusy(barberId: string, from: string, to: string, cb: (s: BusySlot[]) => void): Unsubscribe;
  setAppointmentStatus(a: Appointment, status: AppointmentStatus): Promise<void>;
  toggleBlock(barberId: string, date: string, time: string, blocked: boolean): Promise<void>;
  updateBarber(barberId: string, patch: Partial<Barber>): Promise<void>;

  // ── Dono / administrador ──
  watchAllAppointments(from: string, to: string, cb: (a: Appointment[]) => void): Unsubscribe;
  watchAllBusy(from: string, to: string, cb: (s: BusySlot[]) => void): Unsubscribe;
  createBarber(b: NewBarber): Promise<Barber>;
  setBarberAccess(barber: Barber, access: "barber" | "admin", active: boolean): Promise<void>;
  saveService(s: Service): Promise<void>;
  deleteService(id: string): Promise<void>;

  /**
   * Dono: cria o catálogo de serviços e os produtos padrão da loja na primeira vez
   * (só se estiverem vazios). Depois tudo é editado no painel. Devolve true se criou algo.
   */
  ensureDefaults(): Promise<boolean>;

  // ── Loja ──
  /** Produtos ativos (vitrine). */
  listProducts(): Promise<Product[]>;
  /** Todos os produtos, inclusive desativados (administrativo). */
  listAllProducts(): Promise<Product[]>;
  saveProduct(p: Product): Promise<void>;
  deleteProduct(id: string): Promise<void>;
  /** Cria o pedido com preços e estoque atuais. Sempre nasce "novo" (o dono confirma). */
  createOrder(o: NewOrder, profile: Profile | null): Promise<Order>;
  watchMyOrders(uid: string, cb: (o: Order[]) => void): Unsubscribe;
  /** Cliente cancela o próprio pedido enquanto ainda é "novo". */
  cancelMyOrder(o: Order): Promise<void>;
  /** Dono: todos os pedidos. */
  watchOrders(cb: (o: Order[]) => void): Unsubscribe;
  /** Dono: muda o status. Confirmar baixa o estoque; cancelar devolve. */
  setOrderStatus(o: Order, status: OrderStatus): Promise<void>;
}

export class SlotTakenError extends Error {
  constructor() {
    super("Esse horário acabou de ser reservado. Escolha outro, por favor.");
  }
}

export const isStaff = (p: Profile | null | undefined) => p?.role === "barber" || p?.role === "admin";
