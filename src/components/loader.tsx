"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useState } from "react";
import { BarberPole } from "./brand";

/** Duração mínima da tela de carregamento (ms), mesmo que o site já tenha carregado. */
const DURATION = 1000;

/**
 * Fica `true` depois que a tela de carregamento aparece. Vive só na memória da página:
 * ao atualizar (F5) volta a ser `false` e a tela aparece de novo; navegando dentro do
 * site (ex.: voltar do /agendar para o início) ela não se repete.
 */
let shownThisLoad = false;

/**
 * Tela de carregamento: poste de barbeiro girando + barra dourada.
 * Aparece sempre que a página é aberta ou atualizada, por 1 segundo.
 */
export function Loader() {
  const [show, setShow] = useState(true);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (shownThisLoad) {
      setShow(false);
      return;
    }
    const start = performance.now();
    const total = DURATION;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / total);
      setProgress(1 - Math.pow(1 - p, 3));
      if (p < 1) raf = requestAnimationFrame(tick);
      else {
        shownThisLoad = true;
        setShow(false);
      }
    };
    raf = requestAnimationFrame(tick);
    document.documentElement.style.overflow = "hidden";
    return () => {
      cancelAnimationFrame(raf);
      document.documentElement.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    if (!show) document.documentElement.style.overflow = "";
  }, [show]);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          key="loader"
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden bg-ink"
          exit={{ opacity: 0, pointerEvents: "none" }}
          transition={{ duration: 0.4 }}
        >
          <div className="relative flex flex-col items-center">
            <motion.div
              initial={{ y: 16, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
            >
              <BarberPole className="relative h-40 w-auto" />
            </motion.div>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="mt-8 font-display text-xl tracking-[0.42em] text-bone"
            >
              MB <span className="text-gold">STYLE</span>
            </motion.p>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="mt-2 text-[0.62rem] uppercase tracking-[0.4em] text-mute"
            >
              Produtor de autoestima
            </motion.p>
            <div className="mt-8 h-1 w-44 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-gold" style={{ width: `${progress * 100}%` }} />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Atraso (s) para as animações de entrada esperarem a tela de carregamento. */
export function introDelay() {
  return shownThisLoad ? 0.1 : DURATION / 1000 + 0.15;
}
