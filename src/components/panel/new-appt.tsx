"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, Lock, Plus } from "lucide-react";
import { clsx } from "clsx";
import { useApp } from "../providers";
import { Field, Spinner, inputCls } from "../ui";
import { Modal, btnGhost, btnGold, selectCls } from "./kit";
import { data, SlotTakenError } from "@/lib/data";
import { brl, fmtDur, fmtLong, maskPhone, onlyDigits, priceFor, slotsNeeded, stepOf, toHHmm, toMin, workingSlots } from "@/lib/time";
import type { Barber } from "@/lib/types";

/** Horários de início em que o serviço cabe (blocos consecutivos livres). Para o painel: aceita horário que já passou (encaixe). */
export function fitStarts(barber: Barber, date: string, busy: Set<string>, duration: number) {
  const all = workingSlots(barber, date);
  const set = new Set(all);
  const step = stepOf(barber);
  const need = slotsNeeded(duration, step);
  return all.filter((t) => {
    for (let i = 0; i < need; i++) {
      const x = toHHmm(toMin(t) + i * step);
      if (!set.has(x) || busy.has(x)) return false;
    }
    return true;
  });
}

/** Lançar um cliente na agenda pelo painel (telefone, balcão, encaixe) — já entra confirmado. */
export function NewApptModal({
  open,
  onClose,
  barber,
  date,
  time,
  busy,
}: {
  open: boolean;
  onClose: () => void;
  barber: Barber;
  date: string;
  time: string | null;
  busy: Set<string>;
}) {
  const { services, profile } = useApp();
  const main = services.filter((s) => !s.addon && barber.serviceIds.includes(s.id));
  const addons = services.filter((s) => s.addon && barber.serviceIds.includes(s.id));
  const [serviceId, setServiceId] = useState("");
  const [extraIds, setExtraIds] = useState<string[]>([]);
  const [start, setStart] = useState(time ?? "");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setServiceId(main[0]?.id ?? "");
    setExtraIds([]);
    setStart(time ?? "");
    setName("");
    setPhone("");
    setNotes("");
    setError(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, time]);

  const svc = main.find((s) => s.id === serviceId);
  const extras = addons.filter((a) => extraIds.includes(a.id));
  const duration = (svc?.duration ?? 0) + extras.reduce((t, e) => t + e.duration, 0);
  const total = svc ? priceFor(barber, svc) + extras.reduce((t, e) => t + priceFor(barber, e), 0) : 0;
  const starts = useMemo(() => fitStarts(barber, date, busy, duration || 1), [barber, date, busy, duration]);
  const fits = starts.includes(start);

  async function save() {
    if (!svc || !start) return;
    if (name.trim().length < 2) return setError("Informe o nome do cliente.");
    if (phone && onlyDigits(phone).length < 10) return setError("Celular incompleto (ou deixe em branco).");
    if (!fits) return setError("Esse serviço não cabe nesse horário. Escolha outro início.");
    setSaving(true);
    setError(null);
    try {
      await data.createBooking(
        { barberId: barber.id, serviceId: svc.id, extraIds, date, time: start, clientName: name.trim(), clientPhone: phone, notes: notes.trim() },
        profile,
      );
      onClose();
    } catch (e) {
      setError(e instanceof SlotTakenError ? e.message : e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function block() {
    if (!start) return;
    setSaving(true);
    await data.toggleBlock(barber.id, date, start, true);
    setSaving(false);
    onClose();
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Novo horário"
      footer={
        <>
          {time && (
            <button onClick={block} disabled={saving} className={clsx(btnGhost, "mr-auto")}>
              <Lock className="h-4 w-4" /> Só bloquear {time}
            </button>
          )}
          <button onClick={save} disabled={saving || !svc || !start} className={btnGold}>
            {saving ? <Spinner /> : <Check className="h-4 w-4" />} Agendar · {brl(total)}
          </button>
        </>
      }
    >
      <p className="text-sm text-mute first-letter:uppercase">
        {fmtLong(date)} · com <span className="text-bone">{barber.nickname || barber.name}</span>
      </p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <Field label="Cliente">
          <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} placeholder="Nome" autoFocus />
        </Field>
        <Field label="Celular (opcional)">
          <input className={inputCls} value={phone} onChange={(e) => setPhone(maskPhone(e.target.value))} placeholder="(15) 99999-9999" inputMode="tel" />
        </Field>
        <Field label="Serviço">
          <select className={clsx(selectCls, "h-13 w-full")} value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
            {main.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} — {brl(priceFor(barber, s))}
              </option>
            ))}
          </select>
        </Field>
        <Field label={`Início · ${fmtDur(duration)}`}>
          <select className={clsx(selectCls, "h-13 w-full tabular-nums")} value={start} onChange={(e) => setStart(e.target.value)}>
            <option value="">Escolha</option>
            {starts.map((t) => (
              <option key={t}>{t}</option>
            ))}
            {start && !fits && <option value={start}>{start} (não cabe)</option>}
          </select>
        </Field>
      </div>
      {addons.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {addons.map((a) => {
            const on = extraIds.includes(a.id);
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => setExtraIds((x) => (on ? x.filter((y) => y !== a.id) : [...x, a.id]))}
                className={clsx("flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs", on ? "border-gold bg-gold/10" : "border-line text-bone/70")}
              >
                {on ? <Check className="h-3 w-3 text-gold" /> : <Plus className="h-3 w-3" />} {a.name} <span className="text-gold">+{brl(priceFor(barber, a))}</span>
              </button>
            );
          })}
        </div>
      )}
      <div className="mt-4">
        <Field label="Observação">
          <input className={inputCls} value={notes} onChange={(e) => setNotes(e.target.value.slice(0, 280))} placeholder="Opcional" />
        </Field>
      </div>
      {error && <p className="mt-4 rounded-xl border border-bad/30 bg-bad/10 px-4 py-2.5 text-sm text-bad">{error}</p>}
    </Modal>
  );
}
