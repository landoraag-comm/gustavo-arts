"use client";

import { useMemo, useState } from "react";
import { format, formatDistanceToNowStrict } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Check, ClipboardList, MapPin, PackageCheck, Search, Store, Truck, X } from "lucide-react";
import { clsx } from "clsx";
import { data } from "@/lib/data";
import { ORDER_FLOW, ORDER_STATUS, PAYMENTS, brl } from "@/lib/store";
import type { Order, OrderStatus, Product } from "@/lib/types";
import { WhatsAppIcon } from "../brand";
import { useApp } from "../providers";
import { ProductImage } from "../store/product-ui";
import { OrderStatusChip } from "../store/order-status";
import { Spinner } from "../ui";
import { Empty, Modal, PageHead, Segmented, btnGhost, btnGold, selectCls } from "./kit";

type Filter = "abertos" | "novo" | "concluido" | "cancelado" | "todos";
const OPEN: OrderStatus[] = ["novo", "confirmado", "pronto"];

const waTo = (phone: string, text: string) => {
  const d = phone.replace(/\D/g, "");
  const full = d.length <= 11 ? `55${d}` : d;
  return `https://wa.me/${full}?text=${encodeURIComponent(text)}`;
};

/** Mensagem pronta da loja para o cliente, conforme o status. */
function storeMessage(o: Order, status: OrderStatus) {
  const first = o.customerName.split(" ")[0];
  const pickup = o.fulfillment === "retirada";
  switch (status) {
    case "confirmado":
      return `Olá, ${first}! Aqui é da Gustavo Arts. Seu pedido ${o.code} foi confirmado e já separamos as peças. Total: ${brl(o.total)} (${PAYMENTS[o.payment]}).`;
    case "pronto":
      return pickup
        ? `Olá, ${first}! Seu pedido ${o.code} está pronto para retirar na loja. Te esperamos!`
        : `Olá, ${first}! Seu pedido ${o.code} saiu para entrega.`;
    case "concluido":
      return `Valeu pela compra, ${first}! Qualquer coisa sobre o pedido ${o.code}, é só chamar.`;
    case "cancelado":
      return `Olá, ${first}. O pedido ${o.code} foi cancelado. Se quiser, chama aqui que a gente ajuda.`;
    default:
      return `Olá, ${first}! Recebemos seu pedido ${o.code} na Gustavo Arts.`;
  }
}

export function OrdersView({ orders }: { orders: Order[] | null }) {
  const { products } = useApp();
  const [filter, setFilter] = useState<Filter>("abertos");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(null);

  const counts = useMemo(() => {
    const l = orders ?? [];
    return {
      abertos: l.filter((o) => OPEN.includes(o.status)).length,
      novo: l.filter((o) => o.status === "novo").length,
      concluido: l.filter((o) => o.status === "concluido").length,
      cancelado: l.filter((o) => o.status === "cancelado").length,
      todos: l.length,
    };
  }, [orders]);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (orders ?? [])
      .filter((o) =>
        filter === "todos" ? true : filter === "abertos" ? OPEN.includes(o.status) : o.status === filter,
      )
      .filter((o) => !term || `${o.code} ${o.customerName} ${o.customerPhone} ${o.items.map((i) => i.name).join(" ")}`.toLowerCase().includes(term))
      .sort((a, b) => (filter === "abertos" ? OPEN.indexOf(a.status) - OPEN.indexOf(b.status) || a.createdAt - b.createdAt : b.createdAt - a.createdAt));
  }, [orders, filter, q]);

  const current = orders?.find((o) => o.id === sel) ?? null;

  return (
    <div>
      <PageHead
        eyebrow="Loja"
        title="Pedidos"
        sub="Pedidos feitos na vitrine do site. Confirme para separar as peças (o estoque baixa na hora) e avise o cliente pelo WhatsApp."
      />

      <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
        {(
          [
            ["novo", "Novos", "aguardando você"],
            ["abertos", "Em aberto", "novos + separados + prontos"],
            ["concluido", "Concluídos", "no total"],
          ] as const
        ).map(([id, label, hint]) => (
          <button key={id} onClick={() => setFilter(id)} className={clsx("rounded-2xl border bg-coal p-3 text-left transition sm:p-4", filter === id ? "border-gold/50" : "border-line hover:border-bone/20")}>
            <p className="text-[0.7rem] text-mute sm:text-xs">{label}</p>
            <p className={clsx("mt-1 font-display text-2xl tabular-nums sm:text-3xl", id === "novo" && counts.novo > 0 && "text-warn")}>{counts[id]}</p>
            <p className="mt-1 hidden text-xs text-mute sm:block">{hint}</p>
          </button>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <Segmented
          id="order-filter"
          value={filter}
          onChange={setFilter}
          options={[
            { id: "abertos", label: `Em aberto (${counts.abertos})` },
            { id: "novo", label: `Novos (${counts.novo})` },
            { id: "concluido", label: "Concluídos" },
            { id: "cancelado", label: "Cancelados" },
            { id: "todos", label: "Todos" },
          ]}
        />
        <label className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Código, cliente, celular ou produto" className={clsx(selectCls, "w-full pl-9")} />
        </label>
      </div>

      <div className="mt-5 space-y-2.5">
        {orders === null && [0, 1, 2].map((i) => <div key={i} className="h-24 animate-pulse rounded-2xl bg-coal" />)}
        {orders && list.length === 0 && (
          <Empty icon={ClipboardList}>{filter === "abertos" || filter === "novo" ? "Nenhum pedido em aberto. 🎉" : "Nenhum pedido aqui."}</Empty>
        )}
        {list.map((o) => (
          <button
            key={o.id}
            onClick={() => setSel(o.id)}
            className={clsx(
              "flex w-full flex-wrap items-center gap-4 rounded-2xl border bg-coal p-4 text-left transition hover:border-gold/40",
              o.status === "novo" ? "border-warn/40" : "border-line",
            )}
          >
            <Thumbs order={o} products={products} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-medium">{o.customerName}</p>
                <span className="text-xs text-mute">{o.code}</span>
              </div>
              <p className="mt-0.5 truncate text-sm text-bone/70">{o.items.map((i) => `${i.qty}× ${i.name} (${i.size})`).join(" · ")}</p>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-mute">
                <span>{formatDistanceToNowStrict(o.createdAt, { locale: ptBR, addSuffix: true })}</span>
                <span className="flex items-center gap-1">
                  {o.fulfillment === "entrega" ? <Truck className="h-3 w-3" /> : <Store className="h-3 w-3" />}
                  {o.fulfillment === "entrega" ? "Entrega" : "Retirada"}
                </span>
                <span>{PAYMENTS[o.payment].split(" (")[0]}</span>
              </p>
            </div>
            <div className="flex items-center gap-3">
              <OrderStatusChip status={o.status} />
              <span className="font-display text-lg tabular-nums">{brl(o.total)}</span>
            </div>
          </button>
        ))}
      </div>

      {current && <OrderDetail order={current} products={products} onClose={() => setSel(null)} />}
    </div>
  );
}

function Thumbs({ order, products }: { order: Order; products: Product[] }) {
  const imgs = order.items.slice(0, 3).map((i) => products.find((p) => p.id === i.productId)?.images[0] ?? null);
  return (
    <div className="flex -space-x-4">
      {imgs.map((src, i) => (
        <div key={i} className="h-14 w-11 overflow-hidden rounded-lg border-2 border-coal">
          <ProductImage src={src} alt="" className="h-full w-full" />
        </div>
      ))}
    </div>
  );
}

function OrderDetail({ order: o, products, onClose }: { order: Order; products: Product[]; onClose: () => void }) {
  const [busy, setBusy] = useState<OrderStatus | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [notify, setNotify] = useState<OrderStatus | null>(null);

  const go = async (s: OrderStatus) => {
    setBusy(s);
    setErr(null);
    try {
      await data.setOrderStatus(o, s);
      setNotify(s);
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Não foi possível mudar o status.");
    } finally {
      setBusy(null);
    }
  };

  const idx = ORDER_FLOW.indexOf(o.status);
  const next = o.status === "cancelado" ? null : ORDER_FLOW[idx + 1] ?? null;
  const nextLabel: Partial<Record<OrderStatus, string>> = {
    confirmado: "Confirmar e separar",
    pronto: o.fulfillment === "entrega" ? "Saiu para entrega" : "Pronto para retirar",
    concluido: "Entregue e pago",
  };

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={
        <span className="flex flex-wrap items-center gap-3">
          Pedido {o.code} <OrderStatusChip status={o.status} />
        </span>
      }
      footer={
        <>
          {o.status !== "cancelado" && o.status !== "concluido" && (
            <button onClick={() => go("cancelado")} disabled={!!busy} className="mr-auto flex items-center gap-1.5 text-sm text-mute hover:text-bad">
              {busy === "cancelado" ? <Spinner /> : <X className="h-4 w-4" />} Cancelar pedido
            </button>
          )}
          {o.status === "cancelado" && (
            <button onClick={() => go("novo")} disabled={!!busy} className={btnGhost}>
              {busy === "novo" && <Spinner />} Reabrir pedido
            </button>
          )}
          {next && (
            <button onClick={() => go(next)} disabled={!!busy} className={btnGold}>
              {busy === next ? <Spinner /> : <Check className="h-4 w-4" />} {nextLabel[next]}
            </button>
          )}
        </>
      }
    >
      <div className="space-y-6">
        {/* linha do tempo */}
        <ol className="grid grid-cols-4 gap-1.5">
          {ORDER_FLOW.map((s, i) => {
            const reached = o.status !== "cancelado" && i <= idx;
            return (
              <li key={s} className="min-w-0">
                <div className={clsx("h-1 rounded-full", reached ? "bg-gold" : "bg-bone/10")} />
                <p className={clsx("mt-1.5 truncate text-[0.68rem]", reached ? "text-bone" : "text-mute")}>{ORDER_STATUS[s].short}</p>
              </li>
            );
          })}
        </ol>
        <p className="-mt-3 text-xs text-mute">{ORDER_STATUS[o.status].hint}</p>

        {notify && (
          <a
            href={waTo(o.customerPhone, storeMessage(o, notify))}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setNotify(null)}
            className="flex items-center justify-between gap-3 rounded-2xl border border-[#25D366]/40 bg-[#25D366]/10 p-4 text-sm"
          >
            <span>
              <b>Status atualizado.</b> Avisar {o.customerName.split(" ")[0]} no WhatsApp?
            </span>
            <WhatsAppIcon className="h-5 w-5 shrink-0 text-[#25D366]" />
          </a>
        )}
        {err && <p className="rounded-xl border border-bad/30 bg-bad/10 p-3 text-sm text-bad">{err}</p>}

        <div className="grid gap-5 sm:grid-cols-2">
          <section className="rounded-2xl border border-line p-4">
            <p className="label text-gold">Cliente</p>
            <p className="mt-2 font-medium">{o.customerName}</p>
            <p className="text-sm text-bone/70">{o.customerPhone}</p>
            {o.customerEmail && <p className="text-sm text-mute">{o.customerEmail}</p>}
            <a
              href={waTo(o.customerPhone, storeMessage(o, o.status))}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex h-9 items-center gap-2 rounded-full bg-[#25D366] px-4 text-xs font-semibold text-ink"
            >
              <WhatsAppIcon className="h-4 w-4" /> Chamar no WhatsApp
            </a>
          </section>
          <section className="rounded-2xl border border-line p-4 text-sm">
            <p className="label text-gold">Entrega e pagamento</p>
            <p className="mt-2 flex items-center gap-2">
              {o.fulfillment === "entrega" ? <Truck className="h-4 w-4 text-mute" /> : <Store className="h-4 w-4 text-mute" />}
              {o.fulfillment === "entrega" ? "Entrega" : "Retirada na loja"}
            </p>
            {o.address && (
              <p className="mt-1 flex items-start gap-2 text-bone/70">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-mute" /> {o.address}
              </p>
            )}
            <p className="mt-2 text-bone/80">{PAYMENTS[o.payment]}</p>
            {o.notes && <p className="mt-2 rounded-lg bg-bone/5 p-2 text-bone/70">“{o.notes}”</p>}
            <p className="mt-3 text-xs text-mute">Feito em {format(o.createdAt, "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}</p>
          </section>
        </div>

        <section>
          <p className="label text-gold">Itens</p>
          <ul className="mt-2 divide-y divide-line rounded-2xl border border-line">
            {o.items.map((i) => {
              const p = products.find((x) => x.id === i.productId);
              return (
                <li key={i.productId + i.size} className="flex items-center gap-3 p-3">
                  <div className="h-14 w-11 shrink-0 overflow-hidden rounded-lg">
                    <ProductImage src={p?.images[0]} alt={i.name} className="h-full w-full" />
                  </div>
                  <div className="min-w-0 flex-1 text-sm">
                    <p>{i.name}</p>
                    <p className="text-xs text-mute">
                      {i.size === "Único" ? "Tamanho único" : `Tamanho ${i.size}`} · {i.qty}× {brl(i.price)}
                      {p && o.status === "novo" && (
                        <span className={clsx("ml-2", (p.stock[i.size] ?? 0) < i.qty ? "text-bad" : "text-ok")}>
                          · {p.stock[i.size] ?? 0} em estoque
                        </span>
                      )}
                    </p>
                  </div>
                  <span className="text-sm tabular-nums">{brl(i.price * i.qty)}</span>
                </li>
              );
            })}
            <li className="space-y-1 p-3 text-sm">
              <div className="flex justify-between text-mute">
                <span>Subtotal</span>
                <span className="tabular-nums">{brl(o.subtotal)}</span>
              </div>
              {o.fulfillment === "entrega" && (
                <div className="flex justify-between text-mute">
                  <span>Entrega</span>
                  <span className="tabular-nums">{o.deliveryFee ? brl(o.deliveryFee) : "Grátis"}</span>
                </div>
              )}
              <div className="flex items-baseline justify-between pt-1">
                <span>Total</span>
                <span className="font-display text-2xl tabular-nums">{brl(o.total)}</span>
              </div>
            </li>
          </ul>
          {o.stockApplied && (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-mute">
              <PackageCheck className="h-3.5 w-3.5" /> Peças já baixadas do estoque.
            </p>
          )}
        </section>
      </div>
    </Modal>
  );
}
