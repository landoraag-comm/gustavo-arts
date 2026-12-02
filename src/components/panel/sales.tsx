"use client";

import { useMemo, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { AlertTriangle } from "lucide-react";
import { dateKey, parseKey } from "@/lib/time";
import { PERIODS, daysIn, periodRange, previousRange, type PeriodId, type Range } from "@/lib/stats";
import { CATEGORIES, PAYMENTS, brl, categoryLabel, totalStock } from "@/lib/store";
import type { Order, PaymentMethod, Product } from "@/lib/types";
import { HBars, StackedBars } from "./charts";
import { Kpi } from "./dashboard";
import { PageHead, Segmented } from "./kit";
import { ProductImage } from "../store/product-ui";

/** Venda = pedido concluído. Pedidos confirmados/prontos aparecem como "a receber". */
const dayOf = (o: Order) => dateKey(new Date(o.createdAt));
const inR = (o: Order, r: Range) => {
  const d = dayOf(o);
  return d >= r.from && d <= r.to;
};

function summarize(orders: Order[], r: Range) {
  const sold = orders.filter((o) => o.status === "concluido" && inR(o, r));
  const revenue = sold.reduce((s, o) => s + o.subtotal, 0);
  const pieces = sold.reduce((s, o) => s + o.items.reduce((a, i) => a + i.qty, 0), 0);
  return { sold, revenue, count: sold.length, pieces, ticket: sold.length ? revenue / sold.length : 0 };
}

export function SalesView({ orders, products }: { orders: Order[] | null; products: Product[] | null }) {
  const [period, setPeriod] = useState<PeriodId>("30d");
  const [metric, setMetric] = useState<"revenue" | "count">("revenue");
  const now = useMemo(() => new Date(), []);
  const all = orders ?? [];
  const range = periodRange(period, now);
  const cur = summarize(all, range);
  const before = summarize(all, previousRange(range));
  const open = all.filter((o) => ["confirmado", "pronto"].includes(o.status));
  const fresh = all.filter((o) => o.status === "novo");
  const cancelled = all.filter((o) => o.status === "cancelado" && inR(o, range));

  // por dia, empilhado por categoria
  const days = daysIn(range);
  const cats = CATEGORIES.filter((c) => cur.sold.some((o) => o.items.some((i) => (i.category ?? catOf(i.productId, products)) === c.id)));
  const series = cats.map((c, k) => ({
    id: c.id,
    name: c.plural,
    color: `var(--series-${(k % 8) + 1})`,
    values: days.map((d) =>
      cur.sold
        .filter((o) => dayOf(o) === d)
        .reduce(
          (s, o) =>
            s +
            o.items
              .filter((i) => (i.category ?? catOf(i.productId, products)) === c.id)
              .reduce((a, i) => a + (metric === "revenue" ? i.price * i.qty : i.qty), 0),
          0,
        ),
    ),
  }));
  const labels = days.map((d) => format(parseKey(d), days.length > 14 ? "dd/MM" : "EEE dd", { locale: ptBR }));
  const full = days.map((d) => format(parseKey(d), "EEEE, d 'de' MMMM", { locale: ptBR }));

  // ranking de produtos
  const byProduct = new Map<string, { label: string; qty: number; revenue: number }>();
  cur.sold.forEach((o) =>
    o.items.forEach((i) => {
      const x = byProduct.get(i.productId) ?? { label: i.name, qty: 0, revenue: 0 };
      x.qty += i.qty;
      x.revenue += i.qty * i.price;
      byProduct.set(i.productId, x);
    }),
  );
  const top = [...byProduct.entries()].sort((a, b) => b[1].revenue - a[1].revenue).slice(0, 8);

  // tamanhos mais vendidos
  const bySize = new Map<string, number>();
  cur.sold.forEach((o) => o.items.forEach((i) => i.size !== "Único" && bySize.set(i.size, (bySize.get(i.size) ?? 0) + i.qty)));
  const sizes = [...bySize.entries()].sort((a, b) => b[1] - a[1]);

  // pagamento e entrega
  const byPay = (Object.keys(PAYMENTS) as PaymentMethod[]).map((k) => ({
    id: k,
    label: PAYMENTS[k].split(" (")[0],
    value: cur.sold.filter((o) => o.payment === k).length,
    note: brl(cur.sold.filter((o) => o.payment === k).reduce((s, o) => s + o.total, 0)),
  }));
  const delivery = cur.sold.filter((o) => o.fulfillment === "entrega").length;

  const low = (products ?? []).filter((p) => p.active && totalStock(p) <= 3).sort((a, b) => totalStock(a) - totalStock(b));
  const stockValue = (products ?? []).filter((p) => p.active).reduce((s, p) => s + totalStock(p) * p.price, 0);
  const periodLabel = PERIODS.find((p) => p.id === period)!.label.toLowerCase();

  return (
    <div>
      <PageHead eyebrow="Loja" title="Vendas" sub="Conta como venda o pedido concluído (entregue e pago). Valores sem a taxa de entrega." />

      <div className="sticky top-0 z-30 -mx-5 mt-6 flex flex-wrap items-center gap-2 border-b border-line bg-ink px-5 py-3 sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12">
        <Segmented id="sales-period" value={period} onChange={setPeriod} options={PERIODS} />
      </div>

      <div className="mt-6 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4 [&>*]:min-w-0">
        <Kpi label="Faturamento" value={brl(cur.revenue)} now={cur.revenue} before={before.revenue} />
        <Kpi label="Vendas" value={String(cur.count)} now={cur.count} before={before.count} />
        <Kpi label="Ticket médio" value={brl(cur.ticket)} now={cur.ticket} before={before.ticket} />
        <Kpi label="Peças vendidas" value={String(cur.pieces)} now={cur.pieces} before={before.pieces} />
        <Kpi label="A receber" value={brl(open.reduce((s, o) => s + o.total, 0))} hint={`${open.length} confirmado(s) / pronto(s)`} />
        <Kpi label="Pedidos novos" value={String(fresh.length)} hint="esperando confirmação" />
        <Kpi label="Cancelados" value={String(cancelled.length)} hint={`no período · ${brl(cancelled.reduce((s, o) => s + o.total, 0))}`} />
        <Kpi label="Estoque na vitrine" value={brl(stockValue)} hint={`${(products ?? []).filter((p) => p.active).reduce((s, p) => s + totalStock(p), 0)} peças a preço de venda`} />
      </div>

      <section className="mt-6 rounded-3xl border border-line bg-coal p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl">{metric === "revenue" ? "Faturamento" : "Peças"} por dia</h2>
            <p className="text-xs text-mute">{periodLabel} · por categoria</p>
          </div>
          <Segmented id="sales-metric" value={metric} onChange={setMetric} options={[{ id: "revenue", label: "R$" }, { id: "count", label: "Peças" }]} />
        </div>
        <div className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-bone/70">
          {series.map((s) => (
            <span key={s.id} className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: s.color }} />
              {s.name}
            </span>
          ))}
        </div>
        <div className="mt-4">
          {series.length ? (
            <StackedBars labels={labels} fullLabels={full} series={series} format={(v) => (metric === "revenue" ? brl(v).replace(",00", "") : String(Math.round(v)))} />
          ) : (
            <p className="py-16 text-center text-sm text-mute">Nenhuma venda concluída {periodLabel}.</p>
          )}
        </div>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="rounded-3xl border border-line bg-coal p-5 sm:p-6">
          <h2 className="font-display text-xl">Mais vendidos</h2>
          <p className="text-xs text-mute">{periodLabel} · por faturamento</p>
          {top.length === 0 ? (
            <p className="py-10 text-center text-sm text-mute">Sem vendas no período.</p>
          ) : (
            <ol className="mt-4 divide-y divide-line">
              {top.map(([id, v], i) => {
                const p = products?.find((x) => x.id === id);
                return (
                  <li key={id} className="flex items-center gap-3 py-2.5">
                    <span className="w-5 text-center font-display text-sm text-mute">{i + 1}</span>
                    <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg">
                      <ProductImage src={p?.images[0]} alt={v.label} className="h-full w-full" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm">{v.label}</p>
                      <p className="text-xs text-mute">
                        {v.qty} peça(s){p ? ` · ${categoryLabel(p.category)}` : ""}
                      </p>
                    </div>
                    <span className="text-sm tabular-nums">{brl(v.revenue)}</span>
                  </li>
                );
              })}
            </ol>
          )}
        </section>

        <div className="space-y-6">
          <section className="rounded-3xl border border-line bg-coal p-5 sm:p-6">
            <h2 className="font-display text-xl">Pagamento</h2>
            <p className="mb-4 text-xs text-mute">
              vendas {periodLabel} · {cur.count ? Math.round((delivery / cur.count) * 100) : 0}% com entrega
            </p>
            <HBars rows={byPay} />
          </section>
          {sizes.length > 0 && (
            <section className="rounded-3xl border border-line bg-coal p-5 sm:p-6">
              <h2 className="font-display text-xl">Tamanhos que mais saem</h2>
              <div className="mt-4 flex flex-wrap gap-2">
                {sizes.map(([s, n], i) => (
                  <span key={s} className={i === 0 ? "rounded-xl bg-gold px-3 py-2 text-sm font-semibold text-ink" : "rounded-xl border border-line px-3 py-2 text-sm"}>
                    {s} <span className={i === 0 ? "text-ink/60" : "text-mute"}>· {n}</span>
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>

      {low.length > 0 && (
        <section className="mt-6 rounded-3xl border border-warn/30 bg-coal p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-xl">
            <AlertTriangle className="h-5 w-5 text-warn" /> Repor estoque
          </h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {low.map((p) => (
              <li key={p.id} className="flex items-center gap-3 rounded-2xl border border-line p-2.5">
                <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg">
                  <ProductImage src={p.images[0]} alt={p.name} className="h-full w-full" />
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate">{p.name}</p>
                  <p className="text-xs text-mute">{p.sizes.map((s) => `${s}: ${p.stock[s] ?? 0}`).join(" · ")}</p>
                </div>
                <span className={totalStock(p) === 0 ? "text-xs font-semibold text-bad" : "text-xs text-warn"}>{totalStock(p) === 0 ? "Esgotado" : `${totalStock(p)} un.`}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

const catOf = (id: string, products: Product[] | null) => products?.find((p) => p.id === id)?.category ?? "acessorios";
