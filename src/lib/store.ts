import { site } from "@/config/site";
import type { NewOrder, Order, OrderItem, OrderStatus, PaymentMethod, Product, ProductCategory } from "./types";

/** Regras e textos da loja, usados pelo site, pelo painel e pelas duas fontes de dados. */

export const CATEGORIES: { id: ProductCategory; label: string; plural: string }[] = [
  { id: "camisetas", label: "Camiseta", plural: "Camisetas" },
  { id: "moletons", label: "Moletom", plural: "Moletons" },
  { id: "calcas", label: "Calça", plural: "Calças" },
  { id: "bones", label: "Boné", plural: "Bonés" },
  { id: "acessorios", label: "Acessório", plural: "Acessórios" },
  { id: "cuidados", label: "Cuidados", plural: "Barba & cabelo" },
];
export const categoryLabel = (c: ProductCategory) => CATEGORIES.find((x) => x.id === c)?.plural ?? c;

export const SIZE_PRESETS: Record<string, string[]> = {
  Roupas: ["PP", "P", "M", "G", "GG", "XG"],
  Calças: ["36", "38", "40", "42", "44", "46"],
  Único: ["Único"],
};

export const ORDER_STATUS: Record<OrderStatus, { label: string; short: string; tone: "warn" | "gold" | "ok" | "bad" | "mute"; hint: string }> = {
  novo: { label: "Novo pedido", short: "Novo", tone: "warn", hint: "Chegou pelo site. Confira e confirme com o cliente." },
  confirmado: { label: "Confirmado", short: "Confirmado", tone: "gold", hint: "Peças separadas e baixadas do estoque." },
  pronto: { label: "Pronto", short: "Pronto", tone: "gold", hint: "Pronto para retirar ou saiu para entrega." },
  concluido: { label: "Concluído", short: "Concluído", tone: "ok", hint: "Entregue e pago. Conta nas vendas." },
  cancelado: { label: "Cancelado", short: "Cancelado", tone: "bad", hint: "Não conta nas vendas. Estoque devolvido." },
};
/** Ordem do fluxo de um pedido. */
export const ORDER_FLOW: OrderStatus[] = ["novo", "confirmado", "pronto", "concluido"];
/** Status que tiram as peças do estoque. */
export const HOLDS_STOCK: OrderStatus[] = ["confirmado", "pronto", "concluido"];

export const PAYMENTS: Record<PaymentMethod, string> = {
  pix: "Pix",
  cartao: "Cartão (na retirada/entrega)",
  dinheiro: "Dinheiro",
};

export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export const totalStock = (p: Product) => p.sizes.reduce((s, z) => s + Math.max(0, p.stock[z] ?? 0), 0);
export const inStock = (p: Product, size?: string) => (size ? (p.stock[size] ?? 0) > 0 : totalStock(p) > 0);

export function deliveryFeeFor(subtotal: number, fulfillment: "retirada" | "entrega") {
  if (fulfillment === "retirada") return 0;
  const free = site.store.freeDeliveryFrom;
  return free > 0 && subtotal >= free ? 0 : site.store.deliveryFee;
}

export class StockError extends Error {}

/**
 * Monta o pedido a partir do carrinho com os preços e o estoque ATUAIS dos produtos
 * (o preço nunca vem do navegador do cliente).
 */
export function composeOrder(o: NewOrder, products: Product[]): Omit<Order, "id" | "code" | "clientUid" | "status" | "stockApplied" | "createdAt" | "updatedAt"> {
  const items: OrderItem[] = [];
  for (const it of o.items) {
    const p = products.find((x) => x.id === it.productId);
    if (!p || !p.active) throw new StockError("Um dos produtos do carrinho não está mais disponível.");
    const have = p.stock[it.size] ?? 0;
    if (it.qty < 1) continue;
    if (have < it.qty)
      throw new StockError(
        have > 0 ? `Só temos ${have} un. de ${p.name} (${it.size}). Ajuste a quantidade no carrinho.` : `${p.name} (${it.size}) acabou de esgotar.`,
      );
    items.push({ productId: p.id, name: p.name, size: it.size, qty: Math.min(it.qty, 20), price: p.price, category: p.category });
  }
  if (!items.length) throw new StockError("Seu carrinho está vazio.");
  const subtotal = round(items.reduce((s, i) => s + i.price * i.qty, 0));
  const deliveryFee = deliveryFeeFor(subtotal, o.fulfillment);
  return {
    items,
    subtotal,
    deliveryFee,
    // sem arredondar de novo: as regras do Firestore conferem total == subtotal + entrega
    total: subtotal + deliveryFee,
    customerName: o.customerName.trim().slice(0, 80),
    customerPhone: o.customerPhone.trim().slice(0, 20),
    customerEmail: o.customerEmail?.trim() || null,
    fulfillment: o.fulfillment,
    address: o.fulfillment === "entrega" ? (o.address?.trim().slice(0, 300) ?? null) : null,
    payment: o.payment,
    notes: o.notes?.trim().slice(0, 500) || null,
  };
}

const round = (n: number) => Math.round(n * 100) / 100;

export const orderCode = (id: string) => `GA-${id.replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase()}`;

/** Mudança de estoque ao trocar o status: -1 baixa, +1 devolve, 0 nada. */
export function stockDelta(o: Pick<Order, "stockApplied">, next: OrderStatus): -1 | 0 | 1 {
  const holds = HOLDS_STOCK.includes(next);
  if (holds && !o.stockApplied) return -1;
  if (!holds && o.stockApplied) return 1;
  return 0;
}

/** Texto do pedido para mandar no WhatsApp (cliente → loja, ou loja → cliente). */
export function orderMessage(o: Order) {
  const lines = [
    `*Pedido ${o.code}* — ${site.name}`,
    "",
    ...o.items.map((i) => `• ${i.qty}x ${i.name} (${i.size}) — ${brl(i.price * i.qty)}`),
    "",
    `Subtotal: ${brl(o.subtotal)}`,
    o.fulfillment === "entrega" ? `Entrega: ${o.deliveryFee ? brl(o.deliveryFee) : "grátis"}` : "Retirada na loja",
    `*Total: ${brl(o.total)}*`,
    `Pagamento: ${PAYMENTS[o.payment]}`,
    o.fulfillment === "entrega" && o.address ? `Endereço: ${o.address}` : "",
    "",
    `Nome: ${o.customerName}`,
    o.notes ? `Obs.: ${o.notes}` : "",
  ];
  return lines.filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n").trim();
}
