"use client";

import { useEffect, useState } from "react";
import { Check, Pencil, Plus, RotateCcw, Sparkles, Trash2 } from "lucide-react";
import { clsx } from "clsx";
import { useApp } from "../providers";
import { Field, Spinner, inputCls } from "../ui";
import { Modal, PageHead, Toggle, btnGhost, btnGold, compressPhoto, selectCls } from "./kit";
import { ServicePhoto } from "../home/services";
import { data } from "@/lib/data";
import { slugify } from "@/lib/booking";
import { seedServices } from "@/lib/seed";
import { brl, fmtDur, priceFor } from "@/lib/time";
import type { Barber, Service, ServiceCategory } from "@/lib/types";

export const CATEGORIES: { id: ServiceCategory; label: string }[] = [
  { id: "corte", label: "Cortes" },
  { id: "barba", label: "Barba" },
  { id: "combo", label: "Combos" },
  { id: "quimica", label: "Química" },
  { id: "extra", label: "Adicionais" },
];

/** Tabela serviço × barbeiro. No modo de edição, o dono define quem faz o quê e o preço de cada um. */
export function PriceMatrix({
  team,
  services,
  editable,
  onSaved,
}: {
  team: Barber[];
  services: Service[];
  editable?: boolean;
  onSaved?: () => void;
}) {
  const [draft, setDraft] = useState<Record<string, { serviceIds: string[]; prices: Record<string, number> }>>({});
  const [saving, setSaving] = useState(false);
  const [ok, setOk] = useState(false);
  useEffect(() => {
    setDraft(Object.fromEntries(team.map((b) => [b.id, { serviceIds: [...b.serviceIds], prices: { ...(b.prices ?? {}) } }])));
  }, [team]);

  const changed = team.filter((b) => {
    const d = draft[b.id];
    return d && (JSON.stringify([...d.serviceIds].sort()) !== JSON.stringify([...b.serviceIds].sort()) || JSON.stringify(d.prices) !== JSON.stringify(b.prices ?? {}));
  });

  async function save() {
    setSaving(true);
    for (const b of changed) await data.updateBarber(b.id, draft[b.id]);
    setSaving(false);
    setOk(true);
    setTimeout(() => setOk(false), 1800);
    onSaved?.();
  }

  if (!team.length) return <p className="text-sm text-mute">Nenhum barbeiro ativo.</p>;

  return (
    <div>
      <div className="no-scrollbar overflow-x-auto">
        <table className="w-full min-w-[36rem] text-sm tabular-nums">
          <thead>
            <tr className="text-left text-xs text-mute">
              <th className="sticky left-0 bg-coal pb-3 pr-3 font-normal">Serviço</th>
              <th className="pb-3 pr-3 text-right font-normal">Base</th>
              {team.map((b) => (
                <th key={b.id} className="pb-3 pr-1 text-right font-normal text-bone/80">
                  {b.nickname || b.name.split(" ")[0]}
                </th>
              ))}
            </tr>
          </thead>
          {CATEGORIES.map((c) => {
            const list = services.filter((s) => s.category === c.id);
            if (!list.length) return null;
            return (
              <tbody key={c.id} className="divide-y divide-line">
                <tr>
                  <td colSpan={team.length + 2} className="pb-1 pt-4 text-[0.65rem] uppercase tracking-[0.25em] text-gold">
                    {c.label}
                  </td>
                </tr>
                {list.map((s) => (
                  <tr key={s.id}>
                    <td className="sticky left-0 max-w-[14rem] truncate bg-coal py-2 pr-3">{s.name}</td>
                    <td className="py-2 pr-3 text-right text-mute">{brl(s.price)}</td>
                    {team.map((b) => {
                      const d = draft[b.id];
                      const does = d ? d.serviceIds.includes(s.id) : b.serviceIds.includes(s.id);
                      const own = d ? d.prices[s.id] : b.prices?.[s.id];
                      if (!editable)
                        return (
                          <td key={b.id} className={clsx("py-2 pr-1 text-right", !does ? "text-mute/40" : own !== undefined && own !== s.price ? "text-gold-soft" : "text-bone/80")}>
                            {does ? brl(priceFor(b, s)) : "—"}
                          </td>
                        );
                      return (
                        <td key={b.id} className="py-1.5 pr-1 text-right">
                          <span className="inline-flex items-center gap-1">
                            <button
                              onClick={() =>
                                setDraft((x) => ({
                                  ...x,
                                  [b.id]: { ...d, serviceIds: does ? d.serviceIds.filter((i) => i !== s.id) : [...d.serviceIds, s.id] },
                                }))
                              }
                              aria-label={`${b.name} ${does ? "faz" : "não faz"} ${s.name}`}
                              className={clsx("flex h-5 w-5 items-center justify-center rounded-md border", does ? "border-gold bg-gold text-ink" : "border-line")}
                            >
                              {does && <Check className="h-3 w-3" />}
                            </button>
                            <input
                              type="number"
                              min={0}
                              disabled={!does}
                              value={own ?? ""}
                              placeholder={String(s.price)}
                              onChange={(e) => {
                                const v = e.target.value;
                                const prices = { ...d.prices };
                                if (v === "") delete prices[s.id];
                                else prices[s.id] = Number(v);
                                setDraft((x) => ({ ...x, [b.id]: { ...d, prices } }));
                              }}
                              className="h-8 w-16 rounded-lg border border-line bg-graphite px-2 text-right text-sm outline-none focus:border-gold/60 disabled:opacity-25"
                            />
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            );
          })}
        </table>
      </div>
      {editable && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-mute">Em branco = preço base. Desmarcado = o barbeiro não oferece o serviço.</p>
          <button onClick={save} disabled={saving || (!changed.length && !ok)} className={btnGold}>
            {saving ? <Spinner /> : <Check className="h-4 w-4" />} {ok ? "Salvo!" : changed.length ? `Salvar (${changed.length} barbeiro${changed.length > 1 ? "s" : ""})` : "Sem alterações"}
          </button>
        </div>
      )}
    </div>
  );
}

const emptySvc = (): Service => ({ id: "", name: "", description: "", price: 0, duration: 30, category: "corte", featured: false, addon: false, order: 99 });

export function CatalogView({ team, onTeamChanged }: { team: Barber[]; onTeamChanged: () => void }) {
  const { services, refreshCatalog } = useApp();
  const [edit, setEdit] = useState<Service | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [forAll, setForAll] = useState(true);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const missing = seedServices.filter((s) => !services.some((x) => x.id === s.id));

  async function save() {
    if (!edit) return;
    if (edit.name.trim().length < 2) return setErr("Dê um nome ao serviço.");
    if (!(edit.price >= 0) || !(edit.duration >= 5)) return setErr("Confira preço e duração.");
    setSaving(true);
    setErr(null);
    try {
      let id = edit.id;
      if (isNew) {
        id = slugify(edit.name);
        for (let n = 2; services.some((s) => s.id === id); n++) id = `${slugify(edit.name)}-${n}`;
      }
      const svc: Service = { ...edit, id, name: edit.name.trim(), description: edit.description?.trim() ?? "", addon: edit.category === "extra" ? true : !!edit.addon };
      await data.saveService(svc);
      if (isNew && forAll) {
        for (const b of team) if (!b.serviceIds.includes(id)) await data.updateBarber(b.id, { serviceIds: [...b.serviceIds, id] });
        onTeamChanged();
      }
      await refreshCatalog();
      setEdit(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  async function remove(s: Service) {
    if (!confirm(`Excluir "${s.name}" do catálogo? Agendamentos antigos continuam no histórico.`)) return;
    await data.deleteService(s.id);
    await refreshCatalog();
  }

  async function restore() {
    for (const s of missing) await data.saveService(s);
    for (const b of team) {
      const add = missing.map((s) => s.id).filter((id) => !b.serviceIds.includes(id));
      if (add.length) await data.updateBarber(b.id, { serviceIds: [...b.serviceIds, ...add] });
    }
    await refreshCatalog();
    onTeamChanged();
  }

  return (
    <div>
      <PageHead
        eyebrow="Catálogo"
        title="Serviços e preços"
        sub="O que aparece no site e no agendamento. Adicionais (lavagem pós-corte, sobrancelha…) podem ser somados a qualquer serviço."
        right={
          <div className="flex flex-wrap gap-2">
            {missing.length > 0 && (
              <button onClick={restore} className={btnGhost}>
                <RotateCcw className="h-4 w-4" /> Adicionar {missing.length} do catálogo padrão
              </button>
            )}
            <button
              onClick={() => {
                setEdit(emptySvc());
                setIsNew(true);
                setForAll(true);
                setErr(null);
              }}
              className={btnGold}
            >
              <Plus className="h-4 w-4" /> Novo serviço
            </button>
          </div>
        }
      />

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2 [&>*]:min-w-0">
        {CATEGORIES.map((c) => {
          const list = services.filter((s) => s.category === c.id);
          return (
            <section key={c.id} className="rounded-3xl border border-line bg-coal p-5">
              <h2 className="font-display text-xl">{c.label}</h2>
              {!list.length && <p className="mt-3 text-sm text-mute">Nenhum serviço.</p>}
              <ul className="mt-3 divide-y divide-line">
                {list.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 py-3">
                    <ServicePhoto service={s} className="h-11 w-11 shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-1.5 text-sm">
                        <span className="truncate">{s.name}</span>
                        {s.featured && <Sparkles className="h-3.5 w-3.5 shrink-0 text-gold" aria-label="Destaque" />}
                      </p>
                      <p className="text-xs text-mute">
                        {fmtDur(s.duration)}
                        {s.addon && " · adicional"}
                      </p>
                    </div>
                    <span className="font-display text-lg text-gold">{brl(s.price)}</span>
                    <button
                      onClick={() => {
                        setEdit({ ...s });
                        setIsNew(false);
                        setErr(null);
                      }}
                      aria-label={`Editar ${s.name}`}
                      className="rounded-full p-2 text-mute hover:bg-bone/5 hover:text-bone"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => remove(s)} aria-label={`Excluir ${s.name}`} className="rounded-full p-2 text-mute hover:bg-bone/5 hover:text-bad">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <section className="mt-6 rounded-3xl border border-line bg-coal p-5 sm:p-6">
        <h2 className="font-display text-xl">Preço de cada barbeiro</h2>
        <p className="mb-4 text-xs text-mute">Cada barbeiro pode cobrar diferente pelo mesmo serviço. O cliente vê o valor do barbeiro escolhido.</p>
        <PriceMatrix team={team.filter((b) => b.active)} services={services} editable onSaved={onTeamChanged} />
      </section>

      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={isNew ? "Novo serviço" : "Editar serviço"}
        footer={
          <button onClick={save} disabled={saving} className={btnGold}>
            {saving ? <Spinner /> : <Check className="h-4 w-4" />} Salvar
          </button>
        }
      >
        {edit && (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-center gap-4 sm:col-span-2">
              <ServicePhoto service={edit} className="h-24 w-32 shrink-0 rounded-2xl" />
              <div className="space-y-2 text-xs">
                <label className={clsx(btnGhost, "h-9 cursor-pointer px-3.5 text-xs")}>
                  Enviar foto do corte
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) setEdit({ ...edit, image: await compressPhoto(f, 720) });
                    }}
                  />
                </label>
                {edit.image ? (
                  <button type="button" onClick={() => setEdit({ ...edit, image: null })} className="text-mute hover:text-bad">
                    Voltar para a foto padrão
                  </button>
                ) : (
                  <p className="text-mute">Sem foto própria — usando a foto padrão do tipo.</p>
                )}
              </div>
            </div>
            <div className="sm:col-span-2">
              <Field label="Nome">
                <input className={inputCls} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} placeholder="Ex.: Degradê navalhado" autoFocus />
              </Field>
            </div>
            <Field label="Categoria">
              <select className={clsx(selectCls, "h-13 w-full")} value={edit.category} onChange={(e) => setEdit({ ...edit, category: e.target.value as ServiceCategory })}>
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Ordem no site">
              <input type="number" className={inputCls} value={edit.order} onChange={(e) => setEdit({ ...edit, order: Number(e.target.value) })} />
            </Field>
            <Field label="Preço base (R$)">
              <input type="number" min={0} className={inputCls} value={edit.price} onChange={(e) => setEdit({ ...edit, price: Number(e.target.value) })} />
            </Field>
            <Field label="Duração (min)">
              <input type="number" min={5} step={5} className={inputCls} value={edit.duration} onChange={(e) => setEdit({ ...edit, duration: Number(e.target.value) })} />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Descrição (opcional)">
                <input className={inputCls} value={edit.description ?? ""} onChange={(e) => setEdit({ ...edit, description: e.target.value.slice(0, 160) })} />
              </Field>
            </div>
            <label className="flex items-center gap-3 text-sm">
              <Toggle on={!!edit.featured} onChange={(v) => setEdit({ ...edit, featured: v })} label="Destaque" /> Destaque no site
            </label>
            {edit.category !== "extra" && (
              <label className="flex items-center gap-3 text-sm">
                <Toggle on={!!edit.addon} onChange={(v) => setEdit({ ...edit, addon: v })} label="Adicional" /> Pode ser adicional
              </label>
            )}
            {isNew && (
              <label className="flex items-center gap-3 text-sm sm:col-span-2">
                <Toggle on={forAll} onChange={setForAll} label="Todos fazem" /> Todos os barbeiros oferecem
              </label>
            )}
            {err && <p className="rounded-xl border border-bad/30 bg-bad/10 px-4 py-2.5 text-sm text-bad sm:col-span-2">{err}</p>}
          </div>
        )}
      </Modal>
    </div>
  );
}
