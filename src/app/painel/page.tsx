"use client";

import { AnimatePresence, motion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { addDays } from "date-fns";
import {
  BarChart3,
  CalendarRange,
  Clock4,
  ExternalLink,
  Inbox,
  LayoutGrid,
  LogOut,
  Menu,
  Moon,
  Package,
  ReceiptText,
  Scissors,
  ShoppingBag,
  Sun,
  UserRound,
  Users,
  UsersRound,
} from "lucide-react";
import { clsx } from "clsx";
import { Wordmark } from "@/components/brand";
import { useApp } from "@/components/providers";
import { Avatar, ease } from "@/components/ui";
import { AgendaView } from "@/components/panel/agenda";
import { RequestsView } from "@/components/panel/requests";
import { AvailabilityView } from "@/components/panel/availability";
import { ProfileView } from "@/components/panel/profile";
import { DashboardView } from "@/components/panel/dashboard";
import { TeamAgendaView } from "@/components/panel/team-agenda";
import { TeamView } from "@/components/panel/team";
import { CatalogView } from "@/components/panel/catalog";
import { ClientsView } from "@/components/panel/clients";
import { Modal } from "@/components/panel/kit";
import { ProductsView } from "@/components/panel/products";
import { OrdersView } from "@/components/panel/orders";
import { SalesView } from "@/components/panel/sales";
import { data } from "@/lib/data";
import { dateKey } from "@/lib/time";
import { isUpcoming } from "@/lib/stats";
import type { Appointment, Barber, BusySlot, Order, Product } from "@/lib/types";

type Tab = "visao" | "geral" | "agenda" | "pedidos" | "clientes" | "equipe" | "catalogo" | "horarios" | "perfil" | "vendas" | "loja" | "produtos";
interface TabDef {
  id: Tab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const T: Record<Tab, TabDef> = {
  visao: { id: "visao", label: "Visão geral", icon: BarChart3 },
  geral: { id: "geral", label: "Agenda geral", icon: LayoutGrid },
  agenda: { id: "agenda", label: "Minha agenda", icon: CalendarRange },
  pedidos: { id: "pedidos", label: "Solicitações", icon: Inbox },
  clientes: { id: "clientes", label: "Clientes", icon: Users },
  equipe: { id: "equipe", label: "Equipe", icon: UsersRound },
  catalogo: { id: "catalogo", label: "Catálogo", icon: Scissors },
  horarios: { id: "horarios", label: "Horários", icon: Clock4 },
  perfil: { id: "perfil", label: "Perfil", icon: UserRound },
  vendas: { id: "vendas", label: "Vendas", icon: ReceiptText },
  loja: { id: "loja", label: "Pedidos da loja", icon: ShoppingBag },
  produtos: { id: "produtos", label: "Produtos", icon: Package },
};

const ADMIN_GROUPS: { title: string; tabs: Tab[] }[] = [
  { title: "Barbearia", tabs: ["visao", "geral", "pedidos", "clientes", "equipe", "catalogo"] },
  { title: "Loja", tabs: ["vendas", "loja", "produtos"] },
  { title: "Você", tabs: ["agenda", "horarios", "perfil"] },
];
const BARBER_GROUPS: { title: string; tabs: Tab[] }[] = [{ title: "", tabs: ["agenda", "pedidos", "clientes", "horarios", "perfil"] }];

/** Histórico mínimo carregado (cobre "este mês" comparado ao mês anterior). */
const BASE_HISTORY = 62;

const THEME_KEY = "gustavoarts-painel-tema";

/** Tema do painel (escuro ou claro), lembrado neste navegador. */
function usePanelTheme() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  useEffect(() => {
    try {
      const t = localStorage.getItem(THEME_KEY);
      if (t === "light" || t === "dark") setTheme(t);
    } catch {
      /* sem storage */
    }
  }, []);
  const toggle = () =>
    setTheme((t) => {
      const n = t === "dark" ? "light" : "dark";
      try {
        localStorage.setItem(THEME_KEY, n);
      } catch {
        /* ignore */
      }
      return n;
    });
  return [theme, toggle] as const;
}

function ThemeButton({ theme, onToggle, withLabel }: { theme: "dark" | "light"; onToggle: () => void; withLabel?: boolean }) {
  const light = theme === "light";
  return (
    <button
      onClick={onToggle}
      aria-label={light ? "Usar tema escuro" : "Usar tema claro"}
      title={light ? "Tema escuro" : "Tema claro"}
      className={clsx("flex items-center gap-2 rounded-full text-mute transition hover:text-bone", withLabel ? "w-full px-4 py-2 text-xs hover:bg-bone/5" : "p-2")}
    >
      {light ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
      {withLabel && (light ? "Tema escuro" : "Tema claro")}
    </button>
  );
}

export default function PainelPage() {
  const router = useRouter();
  const { profile, authReady, barbers, services, refreshCatalog, refreshProducts } = useApp();
  const isAdmin = profile?.role === "admin";
  const [tab, setTab] = useState<Tab | null>(null);
  const [more, setMore] = useState(false);
  const [appts, setAppts] = useState<Appointment[]>([]);
  const [busy, setBusy] = useState<BusySlot[]>([]);
  const [team, setTeam] = useState<Barber[]>([]);
  const [theme, toggleTheme] = usePanelTheme();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [allProducts, setAllProducts] = useState<Product[] | null>(null);
  const [historyFrom, setHistoryFrom] = useState(() => dateKey(addDays(new Date(), -BASE_HISTORY)));

  const to = useMemo(() => dateKey(addDays(new Date(), 60)), []);

  useEffect(() => {
    if (!authReady) return;
    if (!profile) router.replace("/entrar");
    else if (profile.role === "client") router.replace("/conta");
  }, [authReady, profile, router]);

  useEffect(() => {
    if (profile && !tab) setTab(profile.role === "admin" ? "visao" : "agenda");
  }, [profile, tab]);

  const reloadTeam = useCallback(async () => {
    if (isAdmin) setTeam(await data.listAllBarbers());
  }, [isAdmin]);
  useEffect(() => {
    if (isAdmin) reloadTeam();
    else setTeam(barbers);
  }, [isAdmin, barbers, reloadTeam]);

  // loja: só o dono vê pedidos e produtos
  const reloadProducts = useCallback(async () => {
    if (isAdmin) setAllProducts(await data.listAllProducts());
  }, [isAdmin]);
  useEffect(() => {
    if (!isAdmin) return;
    // primeira vez: cria o catálogo de serviços e os produtos padrão (editáveis aqui no painel)
    data
      .ensureDefaults()
      .then((created) => {
        reloadProducts();
        if (created) {
          refreshCatalog().catch(() => {});
          refreshProducts().catch(() => {});
        }
      })
      .catch(() => reloadProducts());
    return data.watchOrders(setOrders);
  }, [isAdmin, reloadProducts]); // eslint-disable-line react-hooks/exhaustive-deps
  // estoque muda quando um pedido é confirmado/cancelado
  const stockSig = (orders ?? []).map((o) => o.id + o.stockApplied).join();
  useEffect(() => {
    if (isAdmin && orders) reloadProducts();
  }, [stockSig]); // eslint-disable-line react-hooks/exhaustive-deps

  const barber = (isAdmin ? team : barbers).find((b) => b.id === profile?.barberId) ?? null;

  // agendamentos: o dono vê os de todos; o barbeiro, só os dele
  useEffect(() => {
    if (!profile?.barberId) return;
    if (isAdmin) return data.watchAllAppointments(historyFrom, to, setAppts);
    return data.watchBarberAppointments(profile.barberId, historyFrom, to, setAppts);
  }, [isAdmin, profile?.barberId, historyFrom, to]);

  useEffect(() => {
    if (!barber) return;
    return data.watchBarberBusy(barber.id, dateKey(addDays(new Date(), -14)), to, setBusy);
  }, [barber, to]);

  const ensureFrom = useCallback((key: string) => setHistoryFrom((cur) => (key < cur ? key : cur)), []);

  const mine = isAdmin && barber ? appts.filter((a) => a.barberId === barber.id) : appts;
  const pending = appts.filter((a) => a.status === "pending" && isUpcoming(a));
  const groups = isAdmin ? ADMIN_GROUPS : BARBER_GROUPS;
  const mobileMain: Tab[] = isAdmin ? ["visao", "agenda", "pedidos", "loja"] : ["agenda", "pedidos", "clientes", "horarios", "perfil"];
  const newOrders = (orders ?? []).filter((o) => o.status === "novo").length;

  if (!barber || !tab)
    return (
      <main data-theme={theme} className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-ink px-6 text-center text-bone">
        <span className="h-8 w-8 animate-spin rounded-full border-2 border-gold border-t-transparent" />
        {authReady && profile && profile.role !== "client" && barbers.length > 0 && !barber && !isAdmin && (
          <p className="max-w-sm text-sm text-mute">Seu cadastro de barbeiro não está ativo. Fale com o dono da barbearia.</p>
        )}
      </main>
    );

  const go = (t: Tab) => {
    setTab(t);
    setMore(false);
    window.scrollTo({ top: 0 });
  };

  const badgeCount = (t: Tab) => (t === "pedidos" ? pending.length : t === "loja" ? newOrders : 0);
  const badge = (t: Tab) => badgeCount(t) > 0;

  return (
    <div data-theme={theme} className="min-h-dvh bg-ink text-bone lg:pl-64">
      {/* barra lateral (desktop) */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col overflow-hidden border-r border-line bg-coal p-6 lg:flex">
        <Link href="/">
          <Wordmark sub="Painel" />
        </Link>
        <nav className="no-scrollbar mt-10 min-h-0 flex-1 space-y-6 overflow-y-auto">
          {groups.map((g) => (
            <div key={g.title}>
              {g.title && <p className="mb-2 px-4 text-[0.6rem] uppercase tracking-[0.3em] text-mute/70">{g.title}</p>}
              <div className="space-y-1">
                {g.tabs.map((id) => {
                  const t = T[id];
                  return (
                    <button
                      key={id}
                      onClick={() => go(id)}
                      className={clsx(
                        "relative flex w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-sm transition",
                        tab === id ? "text-bone" : "text-bone/50 hover:text-bone",
                      )}
                    >
                      {tab === id && (
                        <motion.span layoutId="side-tab" className="absolute inset-0 rounded-2xl border border-gold/25 bg-gold/10" transition={{ type: "spring", stiffness: 400, damping: 34 }} />
                      )}
                      <t.icon className={clsx("relative h-4 w-4", tab === id && "text-gold")} />
                      <span className="relative flex-1 text-left">{!isAdmin && id === "agenda" ? "Agenda" : t.label}</span>
                      {badge(id) && (
                        <span className="relative flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1.5 text-[0.65rem] font-bold text-ink">
                          {badgeCount(id)}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <div className="shrink-0 space-y-3 pt-4">
          <ThemeButton theme={theme} onToggle={toggleTheme} withLabel />
          <Link href={`/agendar?barbeiro=${barber.id}`} target="_blank" className="flex items-center gap-2 text-xs text-mute hover:text-gold">
            <ExternalLink className="h-3.5 w-3.5" /> Ver minha página de agendamento
          </Link>
          <div className="flex items-center gap-3 rounded-2xl border border-line p-3">
            <Avatar name={barber.name} photo={barber.photoURL} className="h-10 w-10 rounded-full text-sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{barber.name}</p>
              <p className="text-[0.65rem] text-mute">{isAdmin ? "Dono / administrador" : "Barbeiro"}</p>
            </div>
            <button onClick={() => data.signOut()} aria-label="Sair" className="rounded-full p-2 text-mute hover:bg-bone/5 hover:text-bone">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* topo (mobile) */}
      <header className="safe-top-tight sticky top-0 z-40 flex items-center justify-between border-b border-line bg-ink px-5 pb-3 lg:hidden">
        <Wordmark />
        <div className="flex items-center gap-1">
          <ThemeButton theme={theme} onToggle={toggleTheme} />
          <button onClick={() => data.signOut()} aria-label="Sair" className="rounded-full p-2 text-mute">
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </header>

      <main className="safe-main-pb min-w-0 px-5 pt-8 sm:px-8 lg:px-12 lg:pt-12">
        {data.mode === "demo" && (
          <p className="mb-6 rounded-2xl border border-dashed border-gold/30 px-4 py-2.5 text-xs text-mute">
            Modo demonstração — os dados ficam só neste navegador.
          </p>
        )}
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3, ease }}
          >
            {tab === "visao" && isAdmin && <DashboardView team={team} appts={appts} services={services} onNeedFrom={ensureFrom} />}
            {tab === "geral" && isAdmin && <TeamAgendaView team={team} appts={appts} />}
            {tab === "agenda" && <AgendaView barber={barber} appts={mine} busy={busy} />}
            {tab === "pedidos" && <RequestsView appts={pending} team={isAdmin ? team : undefined} />}
            {tab === "clientes" && <ClientsView appts={appts} team={team} admin={isAdmin} />}
            {tab === "equipe" && isAdmin && <TeamView team={team} appts={appts} me={barber} onChanged={reloadTeam} />}
            {tab === "catalogo" && isAdmin && <CatalogView team={team} onTeamChanged={reloadTeam} />}
            {tab === "horarios" && <AvailabilityView key={barber.id + JSON.stringify(barber.weekly)} barber={barber} onSaved={reloadTeam} />}
            {tab === "perfil" && <ProfileView key={barber.id} barber={barber} onSaved={reloadTeam} />}
            {tab === "vendas" && isAdmin && <SalesView orders={orders} products={allProducts} />}
            {tab === "loja" && isAdmin && <OrdersView orders={orders} />}
            {tab === "produtos" && isAdmin && <ProductsView products={allProducts} onChanged={reloadProducts} />}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* menu flutuante inferior (mobile) */}
      <nav className="glass safe-bottom-nav fixed inset-x-3 z-50 grid grid-cols-5 rounded-full p-1.5 [left:max(0.75rem,env(safe-area-inset-left))] [right:max(0.75rem,env(safe-area-inset-right))] lg:hidden">
        {mobileMain.map((id) => {
          const t = T[id];
          return (
            <button key={id} onClick={() => go(id)} className="relative flex flex-col items-center gap-0.5 rounded-full py-2 text-[0.6rem]">
              {tab === id && <motion.span layoutId="bottom-tab" className="absolute inset-0 rounded-full bg-gold" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
              <t.icon className={clsx("relative h-5 w-5", tab === id ? "text-ink" : "text-bone/60")} />
              <span className={clsx("relative truncate", tab === id ? "font-semibold text-ink" : "text-bone/60")}>
                {id === "agenda" ? "Agenda" : id === "visao" ? "Visão" : id === "geral" ? "Geral" : id === "pedidos" ? "Solicit." : id === "loja" ? "Loja" : t.label}
              </span>
              {badge(id) && <span className="absolute right-3 top-1 h-2 w-2 rounded-full bg-ember" />}
            </button>
          );
        })}
        {isAdmin && (
          <button onClick={() => setMore(true)} className="relative flex flex-col items-center gap-0.5 rounded-full py-2 text-[0.6rem]">
            {!mobileMain.includes(tab) && <motion.span layoutId="bottom-tab" className="absolute inset-0 rounded-full bg-gold" />}
            <Menu className={clsx("relative h-5 w-5", !mobileMain.includes(tab) ? "text-ink" : "text-bone/60")} />
            <span className={clsx("relative", !mobileMain.includes(tab) ? "font-semibold text-ink" : "text-bone/60")}>Mais</span>
          </button>
        )}
      </nav>
      <Modal open={more} onClose={() => setMore(false)} title="Menu">
        <div className="grid grid-cols-2 gap-2">
          {(["geral", "clientes", "equipe", "catalogo", "vendas", "produtos", "horarios", "perfil"] as Tab[]).map((id) => {
            const t = T[id];
            return (
              <button key={id} onClick={() => go(id)} className={clsx("flex items-center gap-3 rounded-2xl border p-4 text-sm", tab === id ? "border-gold bg-gold/10" : "border-line")}>
                <t.icon className="h-5 w-5 text-gold" /> {t.label}
              </button>
            );
          })}
        </div>
      </Modal>
    </div>
  );
}
