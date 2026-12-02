"use client";

import { useSyncExternalStore } from "react";

/** Carrinho da loja: fica no navegador do cliente (localStorage), sem precisar de login. */

export interface CartLine {
  productId: string;
  size: string;
  qty: number;
}

const KEY = "gustavoarts-carrinho-v1";
const EMPTY: CartLine[] = [];
let lines: CartLine[] | null = null;
const listeners = new Set<() => void>();
let openState = false;
const openListeners = new Set<() => void>();

function read(): CartLine[] {
  if (lines) return lines;
  try {
    const raw = localStorage.getItem(KEY);
    lines = raw ? (JSON.parse(raw) as CartLine[]).filter((l) => l && l.productId && l.qty > 0) : [];
  } catch {
    lines = [];
  }
  return lines;
}

function write(next: CartLine[]) {
  lines = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* sem storage: fica só na memória */
  }
  listeners.forEach((l) => l());
}

if (typeof window !== "undefined")
  window.addEventListener("storage", (e) => {
    if (e.key === KEY) {
      lines = null;
      listeners.forEach((l) => l());
    }
  });

export const cart = {
  add(productId: string, size: string, qty = 1, max = 20) {
    const cur = read();
    const i = cur.findIndex((l) => l.productId === productId && l.size === size);
    if (i >= 0) write(cur.map((l, j) => (j === i ? { ...l, qty: Math.min(max, l.qty + qty) } : l)));
    else write([...cur, { productId, size, qty: Math.min(max, qty) }]);
  },
  setQty(productId: string, size: string, qty: number) {
    const cur = read();
    write(qty <= 0 ? cur.filter((l) => !(l.productId === productId && l.size === size)) : cur.map((l) => (l.productId === productId && l.size === size ? { ...l, qty } : l)));
  },
  remove(productId: string, size: string) {
    this.setQty(productId, size, 0);
  },
  clear() {
    write([]);
  },
  open() {
    openState = true;
    openListeners.forEach((l) => l());
  },
  close() {
    openState = false;
    openListeners.forEach((l) => l());
  },
};

export function useCart(): CartLine[] {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    read,
    () => EMPTY,
  );
}

export function useCartOpen(): boolean {
  return useSyncExternalStore(
    (cb) => {
      openListeners.add(cb);
      return () => openListeners.delete(cb);
    },
    () => openState,
    () => false,
  );
}

export const cartCount = (l: CartLine[]) => l.reduce((s, x) => s + x.qty, 0);
