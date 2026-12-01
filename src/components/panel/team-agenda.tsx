"use client";

import { useEffect, useMemo, useState } from "react";
import { addDays, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { clsx } from "clsx";
import { Avatar } from "../ui";
import { ApptCard, endTime } from "./agenda";
import { Modal, PageHead } from "./kit";
import { NewApptModal } from "./new-appt";
import { data } from "@/lib/data";
import { colorOf } from "@/lib/stats";
import { dateKey, fmtLong, parseKey, stepOf, toHHmm, toMin, workingSlots } from "@/lib/time";
import type { Appointment, Barber, BusySlot } from "@/lib/types";

const PX = 1.15; // pixels por minuto

/** Agenda de toda a equipe lado a lado, para o dono ter noção de tudo. */
export function TeamAgendaView({ team, appts }: { team: Barber[]; appts: Appointment[] }) {
  const [date, setDate] = useState(dateKey(new Date()));
  const [busy, setBusy] = useState<BusySlot[]>([]);
  const [open, setOpen] = useState<Appointment | null>(null);
  const [newAt, setNewAt] = useState<{ barber: Barber; time: string } | null>(null);
  const active = team.filter((b) => b.active);

  useEffect(() => data.watchAllBusy(date, date, setBusy), [date]);

  const live = appts.filter((a) => a.date === date && a.status !== "cancelled" && a.status !== "rejected");
  const bounds = useMemo(() => {
    let lo = 8 * 60;
    let hi = 18 * 60;
    active.forEach((b) => {
      const ws = workingSlots(b, date);
      if (ws.length) {
        lo = Math.min(lo, toMin(ws[0]));
        hi = Math.max(hi, toMin(ws[ws.length - 1]) + stepOf(b));
      }
    });
    live.forEach((a) => {
      lo = Math.min(lo, toMin(a.time));
      hi = Math.max(hi, toMin(a.time) + a.duration);
    });
    return { lo: Math.floor(lo / 60) * 60, hi: Math.ceil(hi / 60) * 60 };
  }, [active, date, live]);
  const hours = Array.from({ length: (bounds.hi - bounds.lo) / 60 + 1 }, (_, i) => bounds.lo + i * 60);
  const H = (bounds.hi - bounds.lo) * PX;
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const isToday = date === dateKey(new Date());

  // próximos 7 dias: visão rápida
  const week = Array.from({ length: 7 }, (_, i) => dateKey(addDays(new Date(), i)));

  return (
    <div>
      <PageHead eyebrow="Agenda geral" title={fmtLong(date)} sub="Todos os barbeiros lado a lado. Toque num horário para ver o cliente ou num espaço livre para agendar." />

      {/* semana */}
      <div className="no-scrollbar mt-6 overflow-x-auto rounded-2xl border border-line bg-coal">
        <table className="w-full min-w-[36rem] text-sm tabular-nums">
          <thead>
            <tr className="text-xs text-mute">
              <th className="px-4 py-2.5 text-left font-normal">Próximos dias</th>
              {week.map((d) => (
                <th key={d} className="px-2 py-2.5 font-normal">
                  <button onClick={() => setDate(d)} className={clsx("rounded-full px-2 py-0.5 capitalize", d === date ? "bg-gold text-ink" : "hover:text-bone")}>
                    {format(parseKey(d), "EEE dd", { locale: ptBR }).replace(".", "")}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {active.map((b) => (
              <tr key={b.id}>
                <td className="px-4 py-2">
                  <span className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: colorOf(b.id, team) }} />
                    {b.nickname || b.name.split(" ")[0]}
                  </span>
                </td>
                {week.map((d) => {
                  const list = appts.filter((a) => a.barberId === b.id && a.date === d && (a.status === "confirmed" || a.status === "pending" || a.status === "done"));
                  const pend = list.filter((a) => a.status === "pending").length;
                  const total = workingSlots(b, d).length;
                  const used = list.reduce((s, a) => s + a.slots.length, 0);
                  return (
                    <td key={d} className="px-2 py-2 text-center">
                      {total === 0 ? (
                        <span className="text-xs text-mute/50">folga</span>
                      ) : (
                        <button onClick={() => setDate(d)} className="group inline-flex flex-col items-center" title={`${list.length} agendados · ${Math.max(0, total - used)} horários livres`}>
                          <span>
                            {list.length}
                            {pend > 0 && <span className="ml-1 text-[0.65rem] text-warn">+{pend}?</span>}
                          </span>
                          <span className="mt-1 h-1 w-10 rounded-full bg-bone/[0.06]">
                            <span className="block h-full rounded-full bg-gold" style={{ width: `${Math.min(100, (used / total) * 100)}%` }} />
                          </span>
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="px-4 pb-3 text-[0.68rem] text-mute">Número = agendados · “+n?” = aguardando confirmação · barra = quanto da agenda está ocupada.</p>
      </div>

      <div className="mt-6 flex items-center gap-2">
        <button onClick={() => setDate(dateKey(addDays(parseKey(date), -1)))} className="rounded-full border border-line p-2 hover:border-gold/50" aria-label="Dia anterior">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <button onClick={() => setDate(dateKey(new Date()))} className="rounded-full border border-line px-4 py-1.5 text-sm hover:border-gold/50">
          Hoje
        </button>
        <button onClick={() => setDate(dateKey(addDays(parseKey(date), 1)))} className="rounded-full border border-line p-2 hover:border-gold/50" aria-label="Próximo dia">
          <ChevronRight className="h-4 w-4" />
        </button>
        <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="ml-auto h-9 rounded-full border border-line bg-graphite px-3 text-sm " />
      </div>

      {/* grade do dia */}
      <div className="no-scrollbar mt-4 overflow-x-auto rounded-2xl border border-line bg-coal">
        <div className="flex" style={{ minWidth: `${3.5 + active.length * 11}rem` }}>
          <div className="w-14 shrink-0">
            <div className="h-16" />
            <div className="relative" style={{ height: H }}>
              {hours.map((h) => (
                <span key={h} className="absolute right-2 -translate-y-1/2 text-[10px] tabular-nums text-mute" style={{ top: (h - bounds.lo) * PX }}>
                  {toHHmm(h)}
                </span>
              ))}
            </div>
          </div>
          {active.map((b) => {
            const ws = workingSlots(b, date);
            const step = stepOf(b);
            const mine = live.filter((a) => a.barberId === b.id);
            const blocks = busy.filter((x) => x.barberId === b.id && x.appointmentId === null);
            const busySet = new Set(busy.filter((x) => x.barberId === b.id).map((x) => x.time));
            const color = colorOf(b.id, team);
            return (
              <div key={b.id} className="min-w-[10.5rem] flex-1 border-l border-line">
                <div className="flex h-16 items-center gap-2 border-b border-line px-3">
                  <Avatar name={b.name} photo={b.photoURL} className="h-8 w-8 rounded-full text-[0.7rem]" />
                  <div className="min-w-0">
                    <p className="truncate text-sm">{b.nickname || b.name.split(" ")[0]}</p>
                    <p className="text-[0.65rem] text-mute">{ws.length ? `${mine.length} agend. · ${ws.filter((t) => !busySet.has(t)).length} livres` : "folga"}</p>
                  </div>
                </div>
                <div className="relative" style={{ height: H }}>
                  {hours.map((h) => (
                    <span key={h} className="absolute inset-x-0 border-t border-line/60" style={{ top: (h - bounds.lo) * PX }} />
                  ))}
                  {/* horários de trabalho livres (clicáveis) */}
                  {ws
                    .filter((t) => !busySet.has(t))
                    .map((t) => (
                      <button
                        key={t}
                        onClick={() => setNewAt({ barber: b, time: t })}
                        className="group absolute inset-x-1 rounded-lg bg-bone/[0.025] text-left text-[0.65rem] text-transparent transition hover:bg-gold/10 hover:text-gold"
                        style={{ top: (toMin(t) - bounds.lo) * PX + 1, height: step * PX - 2 }}
                      >
                        <span className="px-2">+ {t}</span>
                      </button>
                    ))}
                  {blocks.map((x) => (
                    <div
                      key={x.id}
                      className="absolute inset-x-1 flex items-center gap-1 rounded-lg px-2 text-[0.65rem] text-mute [background:repeating-linear-gradient(-45deg,rgba(255,255,255,0.05)_0_6px,transparent_6px_12px)]"
                      style={{ top: (toMin(x.time) - bounds.lo) * PX + 1, height: step * PX - 2 }}
                    >
                      <Lock className="h-3 w-3" /> bloqueado
                    </div>
                  ))}
                  {mine.map((a) => (
                    <button
                      key={a.id}
                      onClick={() => setOpen(a)}
                      className={clsx(
                        "absolute inset-x-1 overflow-hidden rounded-lg border px-2 py-1 text-left transition hover:brightness-125",
                        a.status === "pending" ? "border-warn/50 bg-warn/10" : a.status === "noshow" ? "border-bad/30 bg-bad/5 opacity-60" : "border-transparent",
                      )}
                      style={{
                        top: (toMin(a.time) - bounds.lo) * PX + 1,
                        height: Math.max(22, a.duration * PX - 2),
                        background: a.status === "pending" || a.status === "noshow" ? undefined : `color-mix(in srgb, ${color} 22%, transparent)`,
                        borderLeft: `3px solid ${a.status === "pending" ? "var(--color-warn)" : color}`,
                      }}
                    >
                      <p className="truncate text-xs font-medium">{a.clientName}</p>
                      <p className="truncate text-[0.65rem] text-bone/60">
                        {a.time}–{endTime(a)} · {a.serviceName}
                      </p>
                    </button>
                  ))}
                  {isToday && nowMin >= bounds.lo && nowMin <= bounds.hi && (
                    <span className="pointer-events-none absolute inset-x-0 z-10 h-px bg-ember/80" style={{ top: (nowMin - bounds.lo) * PX }} />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-4 text-[0.7rem] text-mute">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded bg-bone/10" /> Livre</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded border border-warn bg-warn/20" /> Aguardando confirmação</span>
        <span className="flex items-center gap-1.5"><span className="h-px w-4 bg-ember" /> Agora</span>
      </div>

      <Modal open={!!open} onClose={() => setOpen(null)} title="Agendamento">
        {open && (() => {
          const cur = appts.find((x) => x.id === open.id) ?? open;
          const b = team.find((x) => x.id === cur.barberId);
          return (
            <div>
              <p className="mb-3 text-sm text-mute">
                Com <span className="text-bone">{b?.nickname || b?.name}</span> · <span className="first-letter:uppercase">{fmtLong(cur.date)}</span>
              </p>
              <ApptCard a={cur} />
            </div>
          );
        })()}
      </Modal>
      {newAt && (
        <NewApptModal
          open
          onClose={() => setNewAt(null)}
          barber={newAt.barber}
          date={date}
          time={newAt.time}
          busy={new Set(busy.filter((x) => x.barberId === newAt.barber.id).map((x) => x.time))}
        />
      )}
    </div>
  );
}
