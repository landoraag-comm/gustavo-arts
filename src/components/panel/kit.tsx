"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Camera, Link2, Trash2, X } from "lucide-react";
import { clsx } from "clsx";
import { Avatar, ease } from "../ui";

/** Cabeçalho padrão das abas do painel. */
export function PageHead({ eyebrow, title, sub, right }: { eyebrow: string; title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="text-[0.7rem] uppercase tracking-[0.35em] text-gold">{eyebrow}</p>
        <h1 className="mt-2 font-display text-[1.9rem] leading-tight sm:text-4xl first-letter:uppercase">{title}</h1>
        {sub && <p className="mt-2 max-w-xl text-sm text-mute">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

/** Janela sobreposta (vira "gaveta" de baixo no celular). */
export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onMouseDown={(e) => e.target === e.currentTarget && onClose()}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ duration: 0.3, ease }}
            className={clsx(
              "flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border border-line bg-coal sm:rounded-3xl",
              wide ? "sm:max-w-3xl" : "sm:max-w-lg",
            )}
          >
            <div className="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
              <h2 className="font-display text-2xl">{title}</h2>
              <button onClick={onClose} aria-label="Fechar" className="rounded-full p-2 text-mute hover:bg-bone/5 hover:text-bone">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className={clsx("overflow-y-auto px-6 pt-5", footer ? "pb-5" : "safe-bottom-bar sm:!pb-5")}>{children}</div>
            {footer && <div className="safe-bottom-bar flex flex-wrap items-center justify-end gap-2 border-t border-line px-6 pt-4 sm:!pb-4">{footer}</div>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => onChange(!on)}
      className={clsx("relative h-7 w-12 shrink-0 rounded-full transition-colors", on ? "bg-gold" : "bg-bone/10")}
    >
      <motion.span
        layout
        transition={{ type: "spring", stiffness: 500, damping: 32 }}
        className={clsx("absolute top-1 h-5 w-5 rounded-full shadow", on ? "right-1 bg-ink" : "left-1 bg-bone/70")}
      />
    </button>
  );
}

/** Botões de opção em linha (filtros de período, de barbeiro…). */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  id,
}: {
  value: T;
  onChange: (v: T) => void;
  options: { id: T; label: string }[];
  id: string;
}) {
  return (
    <div className="no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-full border border-line p-1">
      {options.map((o) => (
        <button
          key={o.id}
          onClick={() => onChange(o.id)}
          className={clsx("relative shrink-0 rounded-full px-3.5 py-1.5 text-xs transition sm:text-sm", value === o.id ? "text-ink" : "text-bone/60 hover:text-bone")}
        >
          {value === o.id && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-full bg-gold" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

export const btnGold =
  "flex h-11 items-center justify-center gap-2 rounded-full bg-gold px-5 text-sm font-semibold text-ink transition hover:bg-gold-soft disabled:cursor-not-allowed disabled:opacity-50";
export const btnGhost =
  "flex h-11 items-center justify-center gap-2 rounded-full border border-line px-5 text-sm transition hover:border-gold/50 disabled:opacity-50";
export const selectCls =
  "h-11 rounded-xl border border-line bg-graphite px-3 text-sm outline-none focus:border-gold/60";

/**
 * Reduz a imagem para um quadrado de até 480px em JPEG (≈ 30–60 KB).
 * Fica guardada no próprio cadastro do barbeiro — não precisa do Firebase Storage (que exige plano pago).
 */
export async function compressPhoto(file: File, size = 480): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error("Não consegui abrir essa imagem."));
      i.src = url;
    });
    const side = Math.min(img.naturalWidth, img.naturalHeight);
    // recorte central, um pouco puxado para cima (onde costuma estar o rosto)
    const sx = (img.naturalWidth - side) / 2;
    const sy = Math.max(0, (img.naturalHeight - side) * 0.3);
    const out = Math.min(size, side);
    const c = document.createElement("canvas");
    c.width = out;
    c.height = out;
    c.getContext("2d")!.drawImage(img, sx, sy, side, side, 0, 0, out, out);
    return c.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function PhotoPicker({ name, value, onChange }: { name: string; value: string | null; onChange: (v: string | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [linkMode, setLinkMode] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={() => input.current?.click()}
        className="group relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl"
        aria-label="Escolher foto"
      >
        <Avatar name={name || "?"} photo={value} className="h-full w-full text-3xl" />
        <span className="absolute inset-0 flex items-center justify-center bg-black/55 opacity-0 transition group-hover:opacity-100">
          <Camera className="h-6 w-6" />
        </span>
      </button>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => input.current?.click()} className="flex h-9 items-center gap-1.5 rounded-full border border-line px-3.5 text-xs hover:border-gold/50">
            <Camera className="h-3.5 w-3.5" /> {value ? "Trocar foto" : "Enviar foto"}
          </button>
          <button type="button" onClick={() => setLinkMode((v) => !v)} className="flex h-9 items-center gap-1.5 rounded-full border border-line px-3.5 text-xs text-mute hover:text-bone">
            <Link2 className="h-3.5 w-3.5" /> Usar link
          </button>
          {value && (
            <button type="button" onClick={() => onChange(null)} className="flex h-9 items-center gap-1.5 rounded-full px-3 text-xs text-mute hover:text-bad">
              <Trash2 className="h-3.5 w-3.5" /> Remover
            </button>
          )}
        </div>
        {linkMode && (
          <input
            className="h-10 w-full rounded-xl border border-line bg-graphite px-3 text-sm outline-none focus:border-gold/60"
            placeholder="https://… ou /fotos/nome.jpg"
            defaultValue={value?.startsWith("data:") ? "" : (value ?? "")}
            onBlur={(e) => e.target.value.trim() && onChange(e.target.value.trim())}
          />
        )}
        <p className="text-[0.7rem] text-mute">Foto quadrada fica melhor. A imagem é reduzida automaticamente.</p>
        {err && <p className="text-xs text-bad">{err}</p>}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          setErr(null);
          try {
            onChange(await compressPhoto(f));
          } catch (x) {
            setErr(x instanceof Error ? x.message : "Erro ao ler a foto.");
          }
        }}
      />
    </div>
  );
}

export function Empty({ icon: Icon, children }: { icon: React.ComponentType<{ className?: string }>; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line p-12 text-center">
      <Icon className="mx-auto h-8 w-8 text-gold" />
      <div className="mt-3 text-sm text-mute">{children}</div>
    </div>
  );
}
