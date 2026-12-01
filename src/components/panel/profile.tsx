"use client";

import { useState } from "react";
import { Check, X } from "lucide-react";
import { clsx } from "clsx";
import { useApp } from "../providers";
import { Field, Spinner, inputCls } from "../ui";
import { PhotoPicker } from "./kit";
import { brl } from "@/lib/time";
import { data } from "@/lib/data";
import type { Barber } from "@/lib/types";

export function ProfileView({ barber, onSaved }: { barber: Barber; onSaved?: () => void }) {
  const { services, refreshCatalog } = useApp();
  const [form, setForm] = useState({
    name: barber.name,
    prices: barber.prices ?? {},
    nickname: barber.nickname || "",
    role: barber.role,
    bio: barber.bio,
    photoURL: barber.photoURL ?? "",
    specialties: barber.specialties,
    serviceIds: barber.serviceIds,
  });
  const [tag, setTag] = useState("");
  const [saving, setSaving] = useState(false);
  const [ok, setOk] = useState(false);

  async function save() {
    setSaving(true);
    const prices = Object.fromEntries(
      Object.entries(form.prices).filter(([id, v]) => Number.isFinite(v) && v >= 0 && form.serviceIds.includes(id)),
    );
    await data.updateBarber(barber.id, {
      ...form,
      prices,
      name: form.name.trim() || barber.name,
      nickname: form.nickname.trim(),
      photoURL: form.photoURL.trim() || null,
    });
    await refreshCatalog();
    onSaved?.();
    setSaving(false);
    setOk(true);
    setTimeout(() => setOk(false), 2000);
  }

  return (
    <div className="max-w-3xl">
      <p className="text-[0.7rem] uppercase tracking-[0.35em] text-gold">Perfil</p>
      <h1 className="mt-2 font-display text-[1.9rem] leading-tight sm:text-4xl">Como você aparece no site</h1>

      <div className="mt-8 rounded-2xl border border-line bg-coal p-5">
        <PhotoPicker name={form.name} value={form.photoURL || null} onChange={(v) => setForm({ ...form, photoURL: v ?? "" })} />
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <Field label="Apelido (opcional)">
          <input className={inputCls} value={form.nickname} onChange={(e) => setForm({ ...form, nickname: e.target.value })} />
        </Field>
        <Field label="Função">
          <input className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
        </Field>
        <div className="sm:col-span-2">
          <Field label="Nome">
            <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Sobre você">
            <textarea
              className={clsx(inputCls, "h-28 resize-none py-3")}
              value={form.bio}
              maxLength={220}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
            />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Especialidades">
            <div className="flex flex-wrap gap-2 rounded-2xl border border-line bg-graphite/70 p-2.5">
              {form.specialties.map((s) => (
                <span key={s} className="flex items-center gap-1 rounded-full bg-gold/15 py-1 pl-3 pr-1.5 text-sm text-gold-soft">
                  {s}
                  <button
                    type="button"
                    onClick={() => setForm({ ...form, specialties: form.specialties.filter((x) => x !== s) })}
                    className="rounded-full p-0.5 hover:bg-gold/20"
                    aria-label={`Remover ${s}`}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
              <input
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && tag.trim()) {
                    e.preventDefault();
                    if (!form.specialties.includes(tag.trim()))
                      setForm({ ...form, specialties: [...form.specialties, tag.trim()].slice(0, 5) });
                    setTag("");
                  }
                }}
                placeholder="Digite e Enter"
                className="min-w-28 flex-1 bg-transparent px-2 text-sm outline-none"
              />
            </div>
          </Field>
        </div>
      </div>

      <h2 className="mt-10 font-display text-2xl">Serviços e seus valores</h2>
      <p className="mt-1 text-sm text-mute">Marque o que você faz. Deixe o valor em branco para usar o preço do catálogo.</p>
      <div className="mt-4 divide-y divide-line rounded-2xl border border-line">
        {services.map((s) => {
          const on = form.serviceIds.includes(s.id);
          const own = form.prices[s.id];
          return (
            <div key={s.id} className={clsx("flex items-center gap-3 px-4 py-2.5 text-sm", !on && "text-mute")}>
              <button
                onClick={() =>
                  setForm({ ...form, serviceIds: on ? form.serviceIds.filter((x) => x !== s.id) : [...form.serviceIds, s.id] })
                }
                className="flex min-w-0 flex-1 items-center gap-3 text-left"
              >
                <span className={clsx("flex h-5 w-5 shrink-0 items-center justify-center rounded-md border", on ? "border-gold bg-gold text-ink" : "border-line")}>
                  {on && <Check className="h-3.5 w-3.5" />}
                </span>
                <span className="truncate">{s.name}</span>
                {s.addon && <span className="text-[0.65rem] text-mute">adicional</span>}
              </button>
              <span className="flex items-center gap-1 text-xs text-mute">
                R$
                <input
                  type="number"
                  min={0}
                  step={1}
                  disabled={!on}
                  value={own ?? ""}
                  placeholder={String(s.price)}
                  onChange={(e) => {
                    const v = e.target.value;
                    const next = { ...form.prices };
                    if (v === "") delete next[s.id];
                    else next[s.id] = Number(v);
                    setForm({ ...form, prices: next });
                  }}
                  className="h-9 w-20 rounded-lg border border-line bg-graphite px-2 text-right text-sm tabular-nums text-bone outline-none focus:border-gold/60 disabled:opacity-30"
                  aria-label={`Seu valor para ${s.name} (catálogo: ${brl(s.price)})`}
                />
              </span>
            </div>
          );
        })}
      </div>

      <button
        onClick={save}
        disabled={saving}
        className="mt-10 flex h-13 items-center gap-2 rounded-full bg-gold px-8 font-semibold text-ink hover:bg-gold-soft"
      >
        {saving ? <Spinner /> : <Check className="h-4 w-4" />} {ok ? "Salvo!" : "Salvar perfil"}
      </button>
    </div>
  );
}
