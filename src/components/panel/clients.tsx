"use client";

import { useMemo, useState } from "react";
import { differenceInCalendarDays } from "date-fns";
import { MessageCircle, Search, Users } from "lucide-react";
import { clsx } from "clsx";
import { Empty, PageHead, Segmented, selectCls } from "./kit";
import { brl, dateKey, fmtShort, onlyDigits, parseKey } from "@/lib/time";
import { clientKey, colorOf, isServed, isUpcoming } from "@/lib/stats";
import type { Appointment, Barber } from "@/lib/types";

type Sort = "recent" | "visits" | "spent";

interface Row {
  key: string;
  name: string;
  phone: string;
  visits: number;
  spent: number;
  last: string | null;
  next: Appointment | null;
  noshow: number;
  favorite: string;
  barbers: string[];
}

export function ClientsView({ appts, team, admin }: { appts: Appointment[]; team: Barber[]; admin?: boolean }) {
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<Sort>("recent");
  const [who, setWho] = useState("all");
  const today = dateKey(new Date());

  const rows = useMemo(() => {
    const m = new Map<string, Appointment[]>();
    appts
      .filter((a) => who === "all" || a.barberId === who)
      .forEach((a) => {
        const k = clientKey(a);
        m.set(k, [...(m.get(k) ?? []), a]);
      });
    const out: Row[] = [];
    m.forEach((list, key) => {
      list.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
      const served = list.filter((a) => isServed(a));
      const svcCount = new Map<string, number>();
      served.forEach((a) => {
        // nome do serviço principal (sem os adicionais)
        const n = a.extras?.length ? a.serviceName.split(" + ").slice(0, -a.extras.length).join(" + ") : a.serviceName;
        svcCount.set(n, (svcCount.get(n) ?? 0) + 1);
      });
      const latest = list[list.length - 1];
      out.push({
        key,
        name: latest.clientName,
        phone: [...list].reverse().find((a) => a.clientPhone)?.clientPhone ?? "",
        visits: served.length,
        spent: served.reduce((s, a) => s + a.price, 0),
        last: served.length ? served[served.length - 1].date : null,
        next: list.find((a) => isUpcoming(a)) ?? null,
        noshow: list.filter((a) => a.status === "noshow").length,
        favorite: [...svcCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—",
        barbers: [...new Set(list.map((a) => a.barberId))],
      });
    });
    return out;
  }, [appts, who]);

  const term = q.trim().toLowerCase();
  const shown = rows
    .filter((r) => !term || r.name.toLowerCase().includes(term) || onlyDigits(r.phone).includes(onlyDigits(term) || "§"))
    .sort((a, b) =>
      sort === "visits" ? b.visits - a.visits : sort === "spent" ? b.spent - a.spent : (b.next?.date ?? b.last ?? "").localeCompare(a.next?.date ?? a.last ?? ""),
    );
  const returning = rows.filter((r) => r.visits >= 2).length;

  return (
    <div>
      <PageHead
        eyebrow="Clientes"
        title={admin ? "Clientes da barbearia" : "Seus clientes"}
        sub="Montado a partir dos agendamentos dos últimos meses. Clientes sem celular aparecem pelo nome."
      />
      <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
        <div className="rounded-2xl border border-line bg-coal p-3 sm:p-4">
          <p className="text-[0.68rem] leading-tight text-mute sm:text-xs">Clientes</p>
          <p className="mt-1 font-display text-2xl tabular-nums sm:text-3xl">{rows.length}</p>
        </div>
        <div className="rounded-2xl border border-line bg-coal p-3 sm:p-4">
          <p className="text-[0.68rem] leading-tight text-mute sm:text-xs">Voltaram 2+ vezes</p>
          <p className="mt-1 font-display text-2xl tabular-nums sm:text-3xl">{returning}</p>
        </div>
        <div className="rounded-2xl border border-line bg-coal p-3 sm:p-4">
          <p className="text-[0.68rem] leading-tight text-mute sm:text-xs">Com horário marcado</p>
          <p className="mt-1 font-display text-2xl tabular-nums sm:text-3xl">{rows.filter((r) => r.next).length}</p>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <label className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nome ou celular" className="h-11 w-full rounded-full border border-line bg-graphite pl-10 pr-4 text-sm outline-none focus:border-gold/60" />
        </label>
        <Segmented id="cli-sort" value={sort} onChange={setSort} options={[{ id: "recent", label: "Recentes" }, { id: "visits", label: "Mais visitas" }, { id: "spent", label: "Mais gastaram" }]} />
        {admin && (
          <select className={selectCls} value={who} onChange={(e) => setWho(e.target.value)} aria-label="Barbeiro">
            <option value="all">Todos os barbeiros</option>
            {team.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nickname || b.name}
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="mt-4">
        {!shown.length ? (
          <Empty icon={Users}>{rows.length ? "Ninguém encontrado com essa busca." : "Os clientes aparecem aqui conforme os agendamentos chegam."}</Empty>
        ) : (
          <>
          <ul className="divide-y divide-line rounded-2xl border border-line bg-coal sm:hidden">
            {shown.slice(0, 300).map((r) => {
              const away = r.last ? differenceInCalendarDays(parseKey(today), parseKey(r.last)) : null;
              return (
                <li key={r.key} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-sm">
                      {admin && r.barbers.map((id) => <span key={id} className="h-2 w-2 shrink-0 rounded-full" style={{ background: colorOf(id, team) }} />)}
                      <span className="truncate">{r.name}</span>
                      {r.noshow > 0 && <span className="shrink-0 text-[0.62rem] text-bad/80">{r.noshow} falta{r.noshow > 1 ? "s" : ""}</span>}
                    </p>
                    <p className="mt-0.5 text-[0.7rem] text-mute tabular-nums">
                      {r.visits} visita{r.visits === 1 ? "" : "s"} · {brl(r.spent)} ·{" "}
                      <span className={clsx(away !== null && away > 45 && !r.next && "text-warn")}>
                        {r.last ? (away === 0 ? "hoje" : `há ${away}d`) : "sem visita"}
                      </span>
                    </p>
                    {r.next && <p className="mt-0.5 text-[0.7rem] text-gold-soft tabular-nums">Próximo: {fmtShort(r.next.date)} {r.next.time}</p>}
                  </div>
                  {r.phone && (
                    <a href={`https://wa.me/55${onlyDigits(r.phone)}`} target="_blank" rel="noopener noreferrer" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line hover:text-ok" aria-label={`WhatsApp de ${r.name}`}>
                      <MessageCircle className="h-4 w-4" />
                    </a>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="no-scrollbar hidden overflow-x-auto rounded-2xl border border-line bg-coal sm:block">
            <table className="w-full min-w-[44rem] text-sm tabular-nums">
              <thead className="text-left text-xs text-mute">
                <tr className="border-b border-line">
                  <th className="px-4 py-3 font-normal">Cliente</th>
                  <th className="px-3 py-3 text-right font-normal">Visitas</th>
                  <th className="px-3 py-3 text-right font-normal">Gastou</th>
                  <th className="px-3 py-3 font-normal">Última vez</th>
                  <th className="px-3 py-3 font-normal">Próximo</th>
                  <th className="px-3 py-3 font-normal">Costuma fazer</th>
                  <th className="px-3 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {shown.slice(0, 300).map((r) => {
                  const away = r.last ? differenceInCalendarDays(parseKey(today), parseKey(r.last)) : null;
                  return (
                    <tr key={r.key} className="hover:bg-bone/[0.02]">
                      <td className="px-4 py-2.5">
                        <p className="flex items-center gap-2">
                          {admin &&
                            r.barbers.map((id) => <span key={id} className="h-2 w-2 shrink-0 rounded-full" style={{ background: colorOf(id, team) }} title={team.find((b) => b.id === id)?.name} />)}
                          <span className="truncate">{r.name}</span>
                          {r.noshow > 0 && <span className="text-[0.65rem] text-bad/80">{r.noshow} falta{r.noshow > 1 ? "s" : ""}</span>}
                        </p>
                        <p className="text-xs text-mute">{r.phone || "sem celular"}</p>
                      </td>
                      <td className="px-3 py-2.5 text-right">{r.visits}</td>
                      <td className="px-3 py-2.5 text-right">{brl(r.spent)}</td>
                      <td className="px-3 py-2.5">
                        {r.last ? (
                          <span className={clsx(away !== null && away > 45 && !r.next && "text-warn")}>
                            {fmtShort(r.last)}
                            <span className="ml-1 text-xs text-mute">{away === 0 ? "hoje" : `há ${away}d`}</span>
                          </span>
                        ) : (
                          <span className="text-mute">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5">{r.next ? `${fmtShort(r.next.date)} ${r.next.time}` : <span className="text-mute">—</span>}</td>
                      <td className="max-w-[12rem] truncate px-3 py-2.5 text-bone/70">{r.favorite}</td>
                      <td className="px-3 py-2.5 text-right">
                        {r.phone && (
                          <a
                            href={`https://wa.me/55${onlyDigits(r.phone)}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line hover:border-ok/60 hover:text-ok"
                            aria-label={`WhatsApp de ${r.name}`}
                          >
                            <MessageCircle className="h-4 w-4" />
                          </a>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
        <p className="mt-3 text-[0.7rem] text-mute">Data em amarelo: não volta há mais de 45 dias e não tem horário marcado — bom momento para chamar no WhatsApp.</p>
      </div>
    </div>
  );
}
