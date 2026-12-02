"use client";

import { clsx } from "clsx";
import { useId } from "react";
import { BARBER_STORE, DESDE, MUSTACHE, RAZOR, REG_R, SCRIPT } from "./logo-paths";

/**
 * Logo oficial da Gustavo Arts (vetor do arquivo GustavoArts-logo-vetorial-clean.svg).
 *
 * O logo da fachada é "cortado": a parte da esquerda (até x = 303,5 no desenho) é preta sobre
 * o painel claro, e o resto é branco sobre o painel preto. O componente reproduz isso:
 *  - variant="split": esquerda escura + direita clara (use sobre um fundo também dividido)
 *  - variant="light": tudo claro (sobre fundo escuro)
 *  - variant="dark": tudo escuro (sobre fundo claro)
 *
 * `full` inclui a navalha com "BARBER & STORE" e "DESDE 2012"; sem ela fica só a assinatura.
 */

/** Onde fica o corte, em fração da largura — usado para alinhar o painel claro do menu. */
export const LOGO_SPLIT = { script: (303.5 - 18) / 834, full: (303.5 - 17) / 839 };
/** Proporção largura/altura. */
export const LOGO_RATIO = { script: 834 / 216, full: 839 / 310 };

const DARK = "#0a0a0a";
const LIGHT = "#f4f0e9";

export function Logo({
  variant = "light",
  full = false,
  className,
  title = "Gustavo Arts — Barber & Store",
}: {
  variant?: "split" | "light" | "dark";
  full?: boolean;
  className?: string;
  title?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const left = variant === "light" ? LIGHT : DARK;
  const right = variant === "dark" ? DARK : LIGHT;
  // texto dentro da navalha: contrasta com a navalha
  const onRazor = right === LIGHT ? DARK : LIGHT;
  const viewBox = full ? "17 22 839 310" : "18 24 834 216";
  return (
    <svg viewBox={viewBox} className={className} role="img" aria-label={title}>
      <defs>
        <clipPath id={`l${uid}`}>
          <rect x="0" y="0" width="303.5" height="345" />
        </clipPath>
        <clipPath id={`r${uid}`}>
          <rect x="303.5" y="0" width="600" height="345" />
        </clipPath>
      </defs>
      <path d={SCRIPT} fillRule="evenodd" fill={left} clipPath={`url(#l${uid})`} />
      <path d={SCRIPT} fillRule="evenodd" fill={right} clipPath={`url(#r${uid})`} />
      <circle cx="837" cy="49" r="11" fill="none" stroke={right} strokeWidth="2.2" />
      <path d={REG_R} fillRule="evenodd" fill={right} />
      {full && (
        <>
          <path d={RAZOR} fillRule="evenodd" fill={right} />
          <path d={BARBER_STORE} fill={onRazor} />
          <path d={DESDE} fill={right} />
        </>
      )}
    </svg>
  );
}

/** Bigode do logo — ícone curto (favicon, avatar da loja no WhatsApp etc.). */
export function Mustache({ className, color = "currentColor" }: { className?: string; color?: string }) {
  return (
    <svg viewBox="476 32 138 40" className={className} aria-hidden>
      <path d={MUSTACHE} fill={color} />
    </svg>
  );
}

/** Selo redondo: bigode claro num círculo escuro. */
export function Monogram({ className }: { className?: string; withRing?: boolean }) {
  return (
    <span className={clsx("inline-flex items-center justify-center rounded-full bg-[#0a0a0a] ring-1 ring-white/15", className)} aria-label="Gustavo Arts">
      <Mustache className="w-[62%]" color={LIGHT} />
    </span>
  );
}

/** Assinatura clara + rótulo — menus do painel, rodapé. */
export function Wordmark({ className, sub }: { className?: string; sub?: string }) {
  return (
    <span className={clsx("inline-flex flex-col items-start leading-none", className)}>
      <Logo variant="light" className="h-8 w-auto" />
      {sub && <span className="mt-1.5 text-[0.55rem] font-semibold uppercase tracking-[0.42em] text-mute">{sub}</span>}
    </span>
  );
}

/** Navalha aberta (ilustração de traço — detalhes e tela de entrada). */
export function StraightRazor({ className }: { className?: string }) {
  const id = `rz-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 220 80" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="1">
          <stop offset="0" stopColor="#bdb6aa" />
          <stop offset=".5" stopColor="#f4f0e9" />
          <stop offset="1" stopColor="#9d968a" />
        </linearGradient>
      </defs>
      <path d="M8 40 Q 60 22 128 30 L 212 34 Q 216 40 212 46 L 128 50 Q 60 58 8 40 Z" fill="#1a1a1a" stroke="#f4f0e9" strokeOpacity=".25" />
      <path d="M118 30 L 212 34 Q 216 40 212 46 L 118 50 Z" fill={`url(#${id})`} />
      <circle cx="118" cy="40" r="5" fill="#0a0a0a" stroke="#f4f0e9" strokeWidth="1.5" />
    </svg>
  );
}

/** Poste de barbeiro (tela de login) — nas cores da marca: preto, creme e vermelho. */
export function BarberPole({ className }: { className?: string }) {
  const u = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 80 220" className={className} aria-hidden>
      <defs>
        <linearGradient id={`m${u}`} x1="0" x2="1">
          <stop offset="0" stopColor="#3b3934" />
          <stop offset=".35" stopColor="#f4f0e9" />
          <stop offset=".6" stopColor="#c9c1b3" />
          <stop offset="1" stopColor="#2d2b27" />
        </linearGradient>
        <radialGradient id={`b${u}`} cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset=".4" stopColor="#d8d0c2" />
          <stop offset="1" stopColor="#3b3934" />
        </radialGradient>
        <linearGradient id={`g${u}`} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity=".55" />
          <stop offset=".25" stopColor="#fff" stopOpacity=".18" />
          <stop offset=".4" stopColor="#fff" stopOpacity="0" />
          <stop offset=".85" stopColor="#000" stopOpacity=".2" />
          <stop offset="1" stopColor="#000" stopOpacity=".6" />
        </linearGradient>
        <pattern id={`p${u}`} width="200" height="48" patternUnits="userSpaceOnUse">
          <rect width="200" height="12" y="0" fill="#f4f0e9" />
          <rect width="200" height="12" y="12" fill="#0a0a0a" />
          <rect width="200" height="12" y="24" fill="#c8312b" />
          <rect width="200" height="12" y="36" fill="#0a0a0a" />
        </pattern>
        <clipPath id={`c${u}`}>
          <rect x="18" y="46" width="44" height="128" rx="6" />
        </clipPath>
      </defs>
      <circle cx="40" cy="18" r="14" fill={`url(#b${u})`} />
      <rect x="22" y="30" width="36" height="6" rx="2" fill={`url(#m${u})`} />
      <rect x="14" y="36" width="52" height="10" rx="3" fill={`url(#m${u})`} />
      <g clipPath={`url(#c${u})`}>
        <g transform="rotate(-28 40 110)">
          <g>
            <rect x="-60" y="-96" width="200" height="384" fill={`url(#p${u})`} />
            <animateTransform attributeName="transform" type="translate" from="0 0" to="0 48" dur="1.1s" repeatCount="indefinite" />
          </g>
        </g>
        <rect x="18" y="46" width="44" height="128" fill={`url(#g${u})`} />
      </g>
      <rect x="14" y="174" width="52" height="10" rx="3" fill={`url(#m${u})`} />
      <rect x="22" y="184" width="36" height="8" rx="2" fill={`url(#m${u})`} />
      <rect x="28" y="192" width="24" height="20" rx="3" fill={`url(#m${u})`} />
    </svg>
  );
}

export function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} fill="currentColor" aria-hidden>
      <path d="M16.04 3C9.4 3 4 8.36 4 14.97c0 2.11.56 4.17 1.62 5.98L4 29l8.27-1.58a12.1 12.1 0 0 0 3.77.6C22.68 28 28 22.64 28 16.03 28 9.4 22.68 3 16.04 3Zm0 22.83c-1.21 0-2.4-.22-3.52-.66l-.25-.1-4.9.94.96-4.76-.17-.27a9.7 9.7 0 0 1-1.49-5.01c0-5.42 4.42-9.82 9.37-9.82 5.43 0 9.67 4.4 9.67 9.82 0 5.43-4.24 9.86-9.67 9.86Zm5.3-7.36c-.29-.15-1.72-.85-1.99-.94-.27-.1-.46-.15-.66.14-.19.29-.75.94-.92 1.13-.17.2-.34.22-.63.07-.29-.15-1.22-.45-2.32-1.43-.86-.76-1.44-1.7-1.6-1.99-.17-.29-.02-.45.13-.59.13-.13.29-.34.44-.51.14-.17.19-.29.29-.48.1-.2.05-.37-.03-.51-.07-.15-.65-1.57-.9-2.15-.23-.56-.47-.48-.65-.49h-.55c-.2 0-.51.07-.78.37-.27.29-1.02 1-1.02 2.42s1.05 2.8 1.19 3c.15.2 2.06 3.14 4.99 4.4.7.3 1.24.48 1.67.62.7.22 1.34.19 1.84.12.56-.08 1.72-.7 1.97-1.38.24-.68.24-1.26.17-1.38-.07-.12-.27-.2-.56-.34Z" />
    </svg>
  );
}

export function InstagramIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}
