"use client";

import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ArrowDownRight, ArrowUpRight, Table2 } from "lucide-react";
import { clsx } from "clsx";
import { Avatar, ease } from "../ui";
import { Heatmap, HBars, Legend, StackedBars, type Series } from "./charts";
import { PageHead, Segmented, selectCls } from "./kit";
import { PriceMatrix } from "./catalog";
import { brl, parseKey, toMin } from "@/lib/time";
import {
  PERIODS,
  colorOf,
  daysIn,
  isServed,
  occupancy,
  periodRange,
  previousRange,
  summarize,
  type PeriodId,
} from "@/lib/stats";
import type { Appointment, Barber, Service } from "@/lib/types";

type Metric = "count" | "revenue";

export function DashboardView({
  team,
  appts,
  services,
  onNeedFrom,
}: {
  team: Barber[];
  appts: Appointment[];
  services: Service[];
  /** Pede para a página carregar o histórico a partir desta data (períodos longos). */
  onNeedFrom?: (key: string) => void;
}) {
  const [period, setPeriod] = useState<PeriodId>("7d");
  const [who, setWho] = useState<string>("all");
  const [metric, setMetric] = useState<Metric>("count");
  const [table, setTable] = useState(false);
  const now = useMemo(() => new Date(), []);

  const visibleTeam = team.filter((b) => b.active || appts.some((a) => a.barberId === b.id));
  const scoped = who === "all" ? appts : appts.filter((a) => a.barberId === who);
  const range = periodRange(period, now);
  const prev = previousRange(range);
  const cur = summarize(scoped, range, now);
  const before = summarize(scoped, prev, now);
  useEffect(() => onNeedFrom?.(prev.from), [prev.from, onNeedFrom]);
  const quick = (["hoje", "semana", "mes"] as const).map((p) => ({ p, s: summarize(scoped, periodRange(p, now), now) }));

  // ── série temporal ──
  const single = range.from === range.to;
  const days = daysIn(range);
  const served = scoped.filter((a) => isServed(a, now) && a.date >= range.from && a.date <= range.to);
  const hours = useMemo(() => {
    const hs = served.map((a) => Math.floor(toMin(a.time) / 60));
    const lo = Math.min(8, ...hs);
    const hi = Math.max(17, ...hs);
    return Array.from({ length: hi - lo + 1 }, (_, i) => lo + i);
  }, [served]);
  const cats = single ? hours.map((h) => `${h}h`) : days.map((d) => format(parseKey(d), days.length > 14 ? "dd/MM" : "EEE dd", { locale: ptBR }));
  const fullCats = single ? hours.map((h) => `${h}h às ${h + 1}h`) : days.map((d) => format(parseKey(d), "EEEE, d 'de' MMMM", { locale: ptBR }));
  const seriesTeam = who === "all" ? visibleTeam : visibleTeam.filter((b) => b.id === who);
  const series: Series[] = seriesTeam.map((b) => ({
    id: b.id,
    name: b.nickname || b.name.split(" ")[0],
    color: who === "all" ? colorOf(b.id, team) : "var(--color-gold)",
    values: (single ? hours : days).map((k) =>
      served
        .filter((a) => a.barberId === b.id && (single ? Math.floor(toMin(a.time) / 60) === k : a.date === k))
        .reduce((s, a) => s + (metric === "count" ? 1 : a.price), 0),
    ),
  }));
  const fmtMetric = (v: number) => (metric === "count" ? String(Math.round(v)) : brl(v));

  // ── ranking ──
  const ranking = visibleTeam
    .map((b) => {
      const s = summarize(appts.filter((a) => a.barberId === b.id), range, now);
      return { b, s, occ: occupancy(b, appts, range, now) };
    })
    .sort((x, y) => y.s.served - x.s.served || y.s.revenue - x.s.revenue);
  const maxServed = Math.max(1, ...ranking.map((r) => r.s.served));

  // ── serviços ──
  const bySvc = new Map<string, { label: string; value: number; revenue: number }>();
  served.forEach((a) => {
    const k = a.serviceId;
    const name = services.find((s) => s.id === k)?.name ?? a.serviceName.split(" + ")[0];
    const cur = bySvc.get(k) ?? { label: name, value: 0, revenue: 0 };
    cur.value++;
    cur.revenue += a.price;
    bySvc.set(k, cur);
    a.extras?.forEach((e) => {
      const x = bySvc.get(e.id) ?? { label: `${e.name} (adicional)`, value: 0, revenue: 0 };
      x.value++;
      x.revenue += e.price;
      bySvc.set(e.id, x);
    });
  });
  const svcRows = [...bySvc.entries()]
    .map(([id, v]) => ({ id, ...v }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 8)
    .map((r) => ({
      id: r.id,
      label: r.label,
      value: r.value,
      note: brl(r.revenue),
      detail: `${r.value} vezes · ${brl(r.revenue)} · ${Math.round((r.value / Math.max(1, served.length)) * 100)}% dos atendimentos`,
    }));

  // ── mapa de calor ──
  const wd = [1, 2, 3, 4, 5, 6, 0];
  const wdName = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
  const wdLong = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
  const heat = wd.map((d) => hours.map((h) => served.filter((a) => parseKey(a.date).getDay() === d && Math.floor(toMin(a.time) / 60) === h).length));
  const heatRows = wd.map((d) => wdName[d]);
  const keepRows = heat.map((r, i) => ({ r, i })).filter(({ r, i }) => r.some(Boolean) || wd[i] !== 0);

  const periodLabel = PERIODS.find((p) => p.id === period)!.label.toLowerCase();

  return (
    <div>
      <PageHead eyebrow="Visão geral" title="Como está a barbearia" sub="Atendidos = concluídos ou confirmados cujo horário já passou. Os números atualizam sozinhos." />

      {/* resumo fixo: dia / semana / mês */}
      <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
        {quick.map(({ p, s }, i) => (
          <motion.div
            key={p}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05, ease }}
            className="min-w-0 rounded-2xl border border-line bg-coal p-3 sm:p-4"
          >
            <p className="text-[0.68rem] text-mute sm:text-xs">{p === "hoje" ? "Hoje" : p === "semana" ? "Semana" : "Mês"}</p>
            <p className="mt-1 flex flex-col font-display text-2xl leading-none sm:flex-row sm:items-baseline sm:gap-2 sm:text-3xl">
              {s.served}
              <span className="mt-1 font-sans text-[0.62rem] text-mute sm:mt-0 sm:text-xs">{s.served === 1 ? "atendido" : "atendidos"}</span>
            </p>
            <p className="mt-1.5 truncate text-[0.68rem] text-bone/70 sm:text-xs">
              {brl(s.revenue)}
              <span className="hidden sm:inline"> · {s.upcoming} ainda agendado{s.upcoming === 1 ? "" : "s"}</span>
            </p>
          </motion.div>
        ))}
      </div>

      {/* filtros, numa linha só */}
      <div className="sticky top-0 z-30 -mx-5 mt-8 flex flex-wrap items-center gap-2 border-b border-line bg-ink px-5 py-3 sm:-mx-8 sm:px-8 lg:-mx-12 lg:px-12">
        <Segmented id="period" value={period} onChange={setPeriod} options={PERIODS} />
        <select className={selectCls} value={who} onChange={(e) => setWho(e.target.value)} aria-label="Barbeiro">
          <option value="all">Todos os barbeiros</option>
          {visibleTeam.map((b) => (
            <option key={b.id} value={b.id}>
              {b.nickname || b.name}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4 [&>*]:min-w-0">
        <Kpi label="Atendimentos" value={String(cur.served)} now={cur.served} before={before.served} />
        <Kpi label="Faturamento" value={brl(cur.revenue)} now={cur.revenue} before={before.revenue} />
        <Kpi label="Ticket médio" value={brl(Math.round(cur.ticket))} now={cur.ticket} before={before.ticket} />
        <Kpi label="Clientes diferentes" value={String(cur.clients)} now={cur.clients} before={before.clients} />
        <Kpi label="Ainda agendados" value={String(cur.upcoming)} hint={cur.pending ? `${cur.pending} aguardando confirmação` : "no período"} />
        <Kpi label="Faltas" value={String(cur.noshow)} hint="clientes que não vieram" />
        <Kpi label="Cancelados / recusados" value={String(cur.cancelled)} hint="horários liberados" />
        <Kpi
          label="Ocupação da agenda"
          value={(() => {
            const os = ranking.filter((r) => (who === "all" || r.b.id === who) && r.occ !== null);
            return os.length ? `${Math.round((os.reduce((s, r) => s + (r.occ ?? 0), 0) / os.length) * 100)}%` : "—";
          })()}
          hint="horários preenchidos até hoje"
        />
      </div>

      {/* atendimentos por dia */}
      <section className="mt-6 rounded-3xl border border-line bg-coal p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl">
              {metric === "count" ? "Cortes" : "Faturamento"} por {single ? "hora" : "dia"}
            </h2>
            <p className="text-xs text-mute">
              {periodLabel} · {who === "all" ? "por barbeiro" : series[0]?.name}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Segmented id="metric" value={metric} onChange={setMetric} options={[{ id: "count", label: "Atendimentos" }, { id: "revenue", label: "R$" }]} />
            <button
              onClick={() => setTable((t) => !t)}
              className={clsx("flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs", table ? "border-gold text-gold" : "border-line text-mute hover:text-bone")}
            >
              <Table2 className="h-3.5 w-3.5" /> Tabela
            </button>
          </div>
        </div>
        <div className="mt-4">
          <Legend series={series} />
        </div>
        <div className="mt-3">
          {table ? (
            <div className="no-scrollbar max-h-80 overflow-auto">
              <table className="w-full text-sm tabular-nums">
                <thead className="sticky top-0 bg-coal text-left text-xs text-mute">
                  <tr>
                    <th className="py-2 pr-3 font-normal">{single ? "Hora" : "Dia"}</th>
                    {series.map((s) => (
                      <th key={s.id} className="py-2 pr-3 text-right font-normal">
                        {s.name}
                      </th>
                    ))}
                    {series.length > 1 && <th className="py-2 text-right font-normal">Total</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {cats.map((c, i) => (
                    <tr key={c}>
                      <td className="py-1.5 pr-3 text-bone/70 first-letter:uppercase">{fullCats[i]}</td>
                      {series.map((s) => (
                        <td key={s.id} className="py-1.5 pr-3 text-right">
                          {fmtMetric(s.values[i])}
                        </td>
                      ))}
                      {series.length > 1 && <td className="py-1.5 text-right">{fmtMetric(series.reduce((t, s) => t + s.values[i], 0))}</td>}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <StackedBars labels={cats} fullLabels={fullCats} series={series} format={fmtMetric} />
          )}
        </div>
      </section>

      <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-[1.35fr_1fr] [&>*]:min-w-0">
        {/* ranking */}
        <section className="rounded-3xl border border-line bg-coal p-5 sm:p-6">
          <h2 className="font-display text-xl">Por barbeiro</h2>
          <p className="text-xs text-mute">{periodLabel} · toque num barbeiro para filtrar o painel</p>
          <ul className="mt-4 divide-y divide-line sm:hidden">
            {ranking.map(({ b, s, occ }) => (
              <li key={b.id}>
                <button
                  onClick={() => setWho(who === b.id ? "all" : b.id)}
                  className={clsx("flex w-full items-center gap-3 py-3 text-left", who !== "all" && who !== b.id && "opacity-40")}
                >
                  <span className="relative shrink-0">
                    <Avatar name={b.name} photo={b.photoURL} className="h-10 w-10 rounded-full text-xs" />
                    <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-coal" style={{ background: colorOf(b.id, team) }} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm">{b.nickname || b.name.split(" ")[0]}</span>
                    <span className="mt-0.5 block text-[0.7rem] text-mute tabular-nums">
                      ticket {s.served ? brl(Math.round(s.ticket)) : "—"} · ocupação {occ === null ? "—" : `${Math.round(occ * 100)}%`} · {s.noshow} falta{s.noshow === 1 ? "" : "s"}
                    </span>
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    <span className="block font-display text-xl leading-none">{s.served}</span>
                    <span className="text-[0.7rem] text-bone/70">{brl(s.revenue)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div className="no-scrollbar mt-4 hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[34rem] text-sm tabular-nums">
              <thead className="text-left text-xs text-mute">
                <tr>
                  <th className="pb-2 font-normal">Barbeiro</th>
                  <th className="pb-2 font-normal">Cortes</th>
                  <th className="pb-2 text-right font-normal">Faturamento</th>
                  <th className="pb-2 text-right font-normal">Ticket</th>
                  <th className="pb-2 text-right font-normal">Por dia</th>
                  <th className="pb-2 text-right font-normal">Ocupação</th>
                  <th className="pb-2 text-right font-normal">Faltas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {ranking.map(({ b, s, occ }) => {
                  const workedDays = daysIn(range).filter((d) => d <= range.to && appts.some((a) => a.barberId === b.id && a.date === d && isServed(a, now))).length;
                  return (
                    <tr
                      key={b.id}
                      onClick={() => setWho(who === b.id ? "all" : b.id)}
                      className={clsx("cursor-pointer transition hover:bg-bone/[0.02]", who !== "all" && who !== b.id && "opacity-40")}
                    >
                      <td className="py-2.5 pr-3">
                        <span className="flex items-center gap-2.5">
                          <span className="relative">
                            <Avatar name={b.name} photo={b.photoURL} className="h-8 w-8 rounded-full text-[0.7rem]" />
                            <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-coal" style={{ background: colorOf(b.id, team) }} />
                          </span>
                          <span className="truncate">{b.nickname || b.name.split(" ")[0]}</span>
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="flex items-center gap-2">
                          <span className="w-6 text-right">{s.served}</span>
                          <span className="h-1.5 w-20 rounded-full bg-bone/[0.04]">
                            <span className="block h-full rounded-full" style={{ width: `${(s.served / maxServed) * 100}%`, background: colorOf(b.id, team) }} />
                          </span>
                        </span>
                      </td>
                      <td className="py-2.5 text-right">{brl(s.revenue)}</td>
                      <td className="py-2.5 text-right text-bone/70">{s.served ? brl(Math.round(s.ticket)) : "—"}</td>
                      <td className="py-2.5 text-right text-bone/70">{workedDays ? (s.served / workedDays).toFixed(1) : "—"}</td>
                      <td className="py-2.5 text-right text-bone/70">{occ === null ? "—" : `${Math.round(occ * 100)}%`}</td>
                      <td className="py-2.5 text-right text-bone/70">{s.noshow}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 hidden text-[0.7rem] text-mute sm:block">“Por dia” = média nos dias em que o barbeiro atendeu.</p>
        </section>

        {/* serviços */}
        <section className="rounded-3xl border border-line bg-coal p-5 sm:p-6">
          <h2 className="font-display text-xl">Serviços mais feitos</h2>
          <p className="mb-5 text-xs text-mute">{periodLabel} · quantidade e quanto rendeu</p>
          {svcRows.length ? <HBars rows={svcRows} /> : <p className="py-8 text-center text-sm text-mute">Nenhum atendimento no período.</p>}
        </section>
      </div>

      <section className="mt-6 rounded-3xl border border-line bg-coal p-5 sm:p-6">
        <h2 className="font-display text-xl">Horários de maior movimento</h2>
        <p className="mb-5 text-xs text-mute">{periodLabel} · atendimentos por dia da semana e hora de início</p>
        <Heatmap
          rows={keepRows.map(({ i }) => heatRows[i])}
          cols={hours.map((h) => `${h}h`)}
          values={keepRows.map(({ r }) => r)}
          describe={(ri, ci, v) => `${wdLong[wd[keepRows[ri].i]]}, ${hours[ci]}h: ${v} atendimento${v === 1 ? "" : "s"}`}
        />
      </section>

      <section className="mt-6 rounded-3xl border border-line bg-coal p-5 sm:p-6">
        <h2 className="font-display text-xl">Quanto custa cada serviço com cada barbeiro</h2>
        <p className="mb-5 text-xs text-mute">Valores atuais. Para mudar, use a aba Catálogo.</p>
        <PriceMatrix team={team.filter((b) => b.active)} services={services} />
      </section>
    </div>
  );
}

export function Kpi({ label, value, now, before, hint }: { label: string; value: string; now?: number; before?: number; hint?: string }) {
  const has = now !== undefined && before !== undefined && before > 0;
  const pct = has ? Math.round(((now! - before!) / before!) * 100) : null;
  return (
    <div className="rounded-2xl border border-line bg-coal p-3 sm:p-4">
      <p className="text-[0.7rem] text-mute sm:text-xs">{label}</p>
      <p className="mt-1 font-display text-xl tabular-nums sm:text-3xl">{value}</p>
      {pct !== null ? (
        <p className={clsx("mt-1 flex items-center gap-0.5 text-xs", pct >= 0 ? "text-ok" : "text-bad")}>
          {pct >= 0 ? <ArrowUpRight className="h-3.5 w-3.5" /> : <ArrowDownRight className="h-3.5 w-3.5" />}
          {pct >= 0 ? "+" : ""}
          {pct}% <span className="ml-1 hidden text-mute sm:inline">vs. período anterior</span><span className="ml-1 text-mute sm:hidden">vs. antes</span>
        </p>
      ) : (
        <p className="mt-1 text-[0.68rem] leading-snug text-mute sm:text-xs">{hint ?? "sem comparação"}</p>
      )}
    </div>
  );
}
