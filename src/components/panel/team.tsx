"use client";

import { useState } from "react";
import { ArrowLeft, CalendarClock, Check, KeyRound, Mail, Pencil, Plus, ShieldCheck, UserPlus } from "lucide-react";
import { clsx } from "clsx";
import { useApp } from "../providers";
import { Avatar, Field, Spinner, inputCls } from "../ui";
import { Modal, PageHead, PhotoPicker, Toggle, btnGhost, btnGold, selectCls } from "./kit";
import { AvailabilityView } from "./availability";
import { data } from "@/lib/data";
import { brl, dateKey, stepOf } from "@/lib/time";
import { isServed, periodRange, summarize } from "@/lib/stats";
import type { Appointment, Barber } from "@/lib/types";

interface Form {
  name: string;
  nickname: string;
  role: string;
  bio: string;
  specialties: string;
  photoURL: string | null;
  email: string;
  password: string;
  access: "barber" | "admin";
  active: boolean;
}

const fromBarber = (b: Barber): Form => ({
  name: b.name,
  nickname: b.nickname ?? "",
  role: b.role,
  bio: b.bio,
  specialties: b.specialties.join(", "),
  photoURL: b.photoURL ?? null,
  email: b.email ?? "",
  password: "",
  access: b.access ?? "barber",
  active: b.active,
});

const blank = (): Form => ({ name: "", nickname: "", role: "Barbeiro", bio: "", specialties: "", photoURL: null, email: "", password: "", access: "barber", active: true });

const tempPassword = () => `mb${Math.random().toString(36).slice(2, 8)}`;

export function TeamView({ team, appts, me, onChanged }: { team: Barber[]; appts: Appointment[]; me: Barber; onChanged: () => void }) {
  const { services, refreshCatalog } = useApp();
  const [editing, setEditing] = useState<Barber | "new" | null>(null);
  const [form, setForm] = useState<Form>(blank());
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [created, setCreated] = useState<{ email: string; password: string } | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [scheduleFor, setScheduleFor] = useState<Barber | null>(null);

  const month = periodRange("mes");
  const today = dateKey(new Date());

  function open(b: Barber | "new") {
    setEditing(b);
    setForm(b === "new" ? { ...blank(), password: tempPassword() } : fromBarber(b));
    setErr(null);
    setCreated(null);
    setResetSent(false);
  }

  async function save() {
    if (form.name.trim().length < 2) return setErr("Informe o nome do barbeiro.");
    const specialties = form.specialties.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 5);
    setSaving(true);
    setErr(null);
    try {
      if (editing === "new") {
        if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) throw new Error("Informe um e-mail válido para o login do barbeiro.");
        if (form.password.length < 6) throw new Error("A senha provisória precisa ter pelo menos 6 caracteres.");
        await data.createBarber({
          name: form.name,
          nickname: form.nickname,
          role: form.role,
          bio: form.bio,
          specialties,
          photoURL: form.photoURL,
          email: form.email,
          password: form.password,
          access: form.access,
          serviceIds: services.map((s) => s.id),
        });
        setCreated({ email: form.email.trim(), password: form.password });
      } else if (editing) {
        await data.updateBarber(editing.id, {
          name: form.name.trim(),
          nickname: form.nickname.trim(),
          role: form.role.trim() || "Barbeiro",
          bio: form.bio.trim(),
          specialties,
          photoURL: form.photoURL,
        });
        if (form.access !== (editing.access ?? "barber") || form.active !== editing.active)
          await data.setBarberAccess(editing, form.access, form.active);
        setEditing(null);
      }
      await refreshCatalog();
      onChanged();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  }

  if (scheduleFor) {
    const fresh = team.find((b) => b.id === scheduleFor.id) ?? scheduleFor;
    return (
      <div>
        <button onClick={() => setScheduleFor(null)} className="mb-6 flex items-center gap-2 text-sm text-mute hover:text-bone">
          <ArrowLeft className="h-4 w-4" /> Voltar para a equipe
        </button>
        <AvailabilityView key={fresh.id} barber={fresh} title={`Horários de ${fresh.nickname || fresh.name.split(" ")[0]}`} onSaved={onChanged} />
      </div>
    );
  }

  const editingBarber = editing && editing !== "new" ? editing : null;
  const isSelf = editingBarber?.id === me.id;

  return (
    <div>
      <PageHead
        eyebrow="Equipe"
        title="Barbeiros"
        sub="Cadastre quem trabalha na barbearia. Cada um entra com o próprio e-mail, tem sua agenda, seus clientes e define os próprios horários."
        right={
          <button onClick={() => open("new")} className={btnGold}>
            <UserPlus className="h-4 w-4" /> Novo barbeiro
          </button>
        }
      />

      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {team.map((b) => {
          const mine = appts.filter((a) => a.barberId === b.id);
          const m = summarize(mine, month);
          const todayList = mine.filter((a) => a.date === today && (a.status === "confirmed" || a.status === "pending" || a.status === "done"));
          const servedToday = todayList.filter((a) => isServed(a)).length;
          return (
            <article key={b.id} className={clsx("rounded-3xl border border-line bg-coal p-5", !b.active && "opacity-50")}>
              <div className="flex items-start gap-4">
                <Avatar name={b.name} photo={b.photoURL} className="h-16 w-16 shrink-0 rounded-2xl text-xl" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-xl leading-tight">
                    {b.name} {b.nickname && <span className="italic text-gold">“{b.nickname}”</span>}
                  </p>
                  <p className="mt-0.5 text-xs text-mute">{b.role}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5 text-[0.65rem]">
                    {b.access === "admin" && (
                      <span className="flex items-center gap-1 rounded-full border border-gold/40 px-2 py-0.5 text-gold">
                        <ShieldCheck className="h-3 w-3" /> Administrador
                      </span>
                    )}
                    {!b.active && <span className="rounded-full border border-line px-2 py-0.5 text-mute">Desativado</span>}
                    {b.id === me.id && <span className="rounded-full border border-line px-2 py-0.5 text-mute">Você</span>}
                  </div>
                </div>
              </div>
              <dl className="mt-5 grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-bone/[0.02] p-2">
                  <dt className="text-[0.6rem] uppercase tracking-wider text-mute">Hoje</dt>
                  <dd className="font-display text-lg tabular-nums">
                    {servedToday}
                    <span className="text-xs text-mute">/{todayList.length}</span>
                  </dd>
                </div>
                <div className="rounded-xl bg-bone/[0.02] p-2">
                  <dt className="text-[0.6rem] uppercase tracking-wider text-mute">No mês</dt>
                  <dd className="font-display text-lg tabular-nums">{m.served}</dd>
                </div>
                <div className="rounded-xl bg-bone/[0.02] p-2">
                  <dt className="text-[0.6rem] uppercase tracking-wider text-mute">Faturou</dt>
                  <dd className="font-display text-lg tabular-nums">{brl(m.revenue)}</dd>
                </div>
              </dl>
              <p className="mt-3 truncate text-xs text-mute">
                {b.email ?? "sem login"} · horários a cada {stepOf(b) === 60 ? "1 hora" : `${stepOf(b)} min`}
              </p>
              <div className="mt-4 flex gap-2">
                <button onClick={() => open(b)} className={clsx(btnGhost, "h-9 flex-1 px-3 text-xs")}>
                  <Pencil className="h-3.5 w-3.5" /> Editar
                </button>
                <button onClick={() => setScheduleFor(b)} className={clsx(btnGhost, "h-9 flex-1 px-3 text-xs")}>
                  <CalendarClock className="h-3.5 w-3.5" /> Horários
                </button>
              </div>
            </article>
          );
        })}
        <button onClick={() => open("new")} className="flex min-h-56 flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-line text-mute transition hover:border-gold/50 hover:text-bone">
          <Plus className="h-6 w-6" /> Adicionar barbeiro
        </button>
      </div>

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing === "new" ? (created ? "Barbeiro cadastrado" : "Novo barbeiro") : "Editar barbeiro"}
        wide
        footer={
          created ? (
            <button onClick={() => setEditing(null)} className={btnGold}>
              <Check className="h-4 w-4" /> Pronto
            </button>
          ) : (
            <button onClick={save} disabled={saving} className={btnGold}>
              {saving ? <Spinner /> : <Check className="h-4 w-4" />} {editing === "new" ? "Cadastrar" : "Salvar"}
            </button>
          )
        }
      >
        {created ? (
          <div className="space-y-4 text-sm">
            <p className="text-bone/80">Passe estes dados para o barbeiro. Ele entra em <strong>/entrar</strong> e já cai no painel dele.</p>
            <div className="rounded-2xl border border-gold/30 bg-gold/5 p-4 font-mono text-sm">
              <p>E-mail: {created.email}</p>
              <p>Senha provisória: {created.password}</p>
            </div>
            <p className="text-xs text-mute">
              A agenda dele já começa no padrão: terça a sexta 9h–19h e sábado 8h–18h, de uma em uma hora. Ele (ou você, em “Horários”) pode mudar.
            </p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <PhotoPicker name={form.name} value={form.photoURL} onChange={(v) => setForm({ ...form, photoURL: v })} />
            </div>
            <Field label="Nome completo">
              <input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus />
            </Field>
            <Field label="Apelido (opcional)">
              <input className={inputCls} value={form.nickname} onChange={(e) => setForm({ ...form, nickname: e.target.value })} />
            </Field>
            <Field label="Função">
              <input className={inputCls} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} placeholder="Barbeiro" />
            </Field>
            <Field label="Especialidades (separe por vírgula)">
              <input className={inputCls} value={form.specialties} onChange={(e) => setForm({ ...form, specialties: e.target.value })} placeholder="Degradê, Barba, Navalhado" />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Sobre (aparece no site)">
                <textarea className={clsx(inputCls, "h-20 resize-none py-3")} maxLength={220} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
              </Field>
            </div>

            <div className="mt-2 border-t border-line pt-4 sm:col-span-2">
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-mute">Acesso ao painel</p>
            </div>
            {editing === "new" ? (
              <>
                <Field label="E-mail de login">
                  <input className={inputCls} type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </Field>
                <Field label="Senha provisória">
                  <input className={inputCls} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                </Field>
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                <span className="flex items-center gap-2 text-sm text-bone/80">
                  <Mail className="h-4 w-4 text-mute" /> {editingBarber?.email ?? "sem e-mail cadastrado"}
                </span>
                {editingBarber?.email && (
                  <button
                    onClick={async () => {
                      try {
                        await data.sendPasswordReset(editingBarber.email!);
                        setResetSent(true);
                      } catch (e) {
                        setErr(e instanceof Error ? e.message : "Não foi possível enviar.");
                      }
                    }}
                    className={clsx(btnGhost, "h-9 px-3 text-xs")}
                  >
                    <KeyRound className="h-3.5 w-3.5" /> {resetSent ? "E-mail enviado!" : "Enviar link para nova senha"}
                  </button>
                )}
              </div>
            )}
            <Field label="Permissão">
              <select
                className={clsx(selectCls, "h-13 w-full")}
                value={form.access}
                disabled={isSelf}
                onChange={(e) => setForm({ ...form, access: e.target.value as Form["access"] })}
              >
                <option value="barber">Barbeiro — vê só a própria agenda</option>
                <option value="admin">Administrador — vê tudo e gerencia a equipe</option>
              </select>
            </Field>
            {editing !== "new" && (
              <label className={clsx("flex items-center gap-3 self-end pb-3 text-sm", isSelf && "opacity-40")}>
                <Toggle on={form.active} onChange={(v) => !isSelf && setForm({ ...form, active: v })} label="Ativo" />
                {form.active ? "Ativo — aparece no site e pode entrar" : "Desativado — some do site e perde o acesso"}
              </label>
            )}
            {err && <p className="rounded-xl border border-bad/30 bg-bad/10 px-4 py-2.5 text-sm text-bad sm:col-span-2">{err}</p>}
          </div>
        )}
      </Modal>
    </div>
  );
}
