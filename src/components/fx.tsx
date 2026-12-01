"use client";

import { animate, motion, useInView } from "framer-motion";
import { clsx } from "clsx";
import { useEffect, useRef, type ReactNode } from "react";
import { ease } from "./ui";

/* Efeitos propositalmente leves: só opacidade e deslocamento curto (GPU),
   sem blur, sem molas no mouse e sem animações ligadas à rolagem. */

/* ───────── Título que entra palavra por palavra ───────── */

export function CharReveal({
  text,
  delay = 0,
  stagger = 0.06,
  className,
  inView = false,
}: {
  text: string;
  delay?: number;
  stagger?: number;
  className?: string;
  inView?: boolean;
}) {
  const words = text.split(" ");
  const anim = inView
    ? { whileInView: { y: 0, opacity: 1 }, viewport: { once: true, margin: "-60px" } }
    : { animate: { y: 0, opacity: 1 } };
  return (
    <span className={clsx("inline", className)} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} aria-hidden>
          <motion.span
            className="inline-block"
            initial={{ y: 14, opacity: 0 }}
            {...anim}
            transition={{ delay: delay + i * stagger, duration: 0.7, ease }}
          >
            {w}
          </motion.span>
          {i < words.length - 1 && " "}
        </span>
      ))}
    </span>
  );
}

export function Diamond({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 10 10" className={className} aria-hidden>
      <path d="M5 0L10 5L5 10L0 5Z" fill="currentColor" />
    </svg>
  );
}

/* ───────── Número que conta ───────── */

export function Counter({ to, className, suffix = "" }: { to: number; className?: string; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  useEffect(() => {
    if (!inView || !ref.current) return;
    const c = animate(0, to, {
      duration: 1.2,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = `${Math.round(v)}${suffix}`;
      },
    });
    return () => c.stop();
  }, [inView, to, suffix]);
  return (
    <span ref={ref} className={className}>
      0{suffix}
    </span>
  );
}

/* ───────── Imagem dentro da moldura (sem parallax) ───────── */

export function ParallaxImage({ src, alt, className }: { src: string; alt: string; className?: string; amount?: number }) {
  return (
    <div className={clsx("relative overflow-hidden", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} className="absolute inset-0 h-full w-full object-cover" loading="lazy" decoding="async" />
    </div>
  );
}

/* ───────── Revelação suave ───────── */

export function MaskReveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  return (
    <motion.div
      className={clsx("relative overflow-hidden", className)}
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.8, delay, ease }}
    >
      {children}
    </motion.div>
  );
}

/* ───────── Texto que rola no hover do botão ───────── */

export function RollText({ children }: { children: string }) {
  return (
    <span className="relative inline-flex overflow-hidden">
      <span className="block transition-transform duration-300 ease-out group-hover:-translate-y-full">{children}</span>
      <span
        aria-hidden
        className="absolute inset-0 block translate-y-full transition-transform duration-300 ease-out group-hover:translate-y-0"
      >
        {children}
      </span>
    </span>
  );
}
