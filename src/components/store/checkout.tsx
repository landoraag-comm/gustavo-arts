"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Banknote, Check, CreditCard, QrCode, ShoppingBag, Store, Truck } from "lucide-react";
import { clsx } from "clsx";
import { site, whatsappLink } from "@/config/site";
import { cart } from "@/lib/cart";
import { data } from "@/lib/data";
import { PAYMENTS, brl, deliveryFeeFor, orderMessage } from "@/lib/store";
import type { Fulfillment, Order, PaymentMethod } from "@/lib/types";
import { WhatsAppIcon } from "../brand";
import { useApp } from "../providers";
import { Field, Spinner, inputCls } from "../ui";
import { FreeShippingBar, useCartDetails } from "./cart-drawer";
import { ProductImage } from "./product-ui";

const phoneMask = (v: string) => {
  const d = v.replace(/\D/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, d.length - 4)}-${d.slice(-4)}`;
};

const PAY_ICONS: Record<PaymentMethod, React.ComponentType<{ className?: string }>> = { pix: QrCode, cartao: CreditCard, dinheiro: Banknote };

export function Checkout() {
  const { profile, refreshProducts } = useApp();
  const { rows, subtotal, problems, ready } = useCartDetails();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [fulfillment, setFulfillment] = useState<Fulfillment>("retirada");
  const [address, setAddress] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("pix");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [fail, setFail] = useState<string | null>(null);
  const [done, setDone] = useState<Order | null>(null);

  useEffect(() => {
    if (!profile) return;
    setName((v) => v || profile.name);
    setPhone((v) => v || phoneMask(profile.phone ?? ""));
    setEmail((v) => v || (profile.email ?? ""));
  }, [profile]);

  // estoque e preço sempre atuais ao abrir a finalização
  useEffect(() => {
    refreshProducts().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (done) return <OrderDone order={done} />;

  const fee = deliveryFeeFor(subtotal, fulfillment);
  const total = subtotal + fee;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (name.trim().length < 2) er.name = "Informe seu nome.";
    if (phone.replace(/\D/g, "").length < 10) er.phone = "Informe um celular com DDD.";
    if (fulfillment === "entrega" && address.trim().length < 8) er.address = "Informe rua, número e bairro.";
    setErrors(er);
    if (Object.keys(er).length) return;
    setSending(true);
    setFail(null);
    try {
      const order = await data.createOrder(
        {
          items: rows.map((r) => ({ productId: r.productId, size: r.size, qty: r.qty })),
          customerName: name,
          customerPhone: phone,
          customerEmail: email,
          fulfillment,
          address,
          payment,
          notes,
        },
        profile,
      );
      cart.clear();
      setDone(order);
      window.scrollTo({ top: 0 });
    } catch (x) {
      setFail(x instanceof Error ? x.message : "Não foi possível enviar o pedido. Tente de novo.");
      refreshProducts().catch(() => {});
    } finally {
      setSending(false);
    }
  };

  if (ready && rows.length === 0)
    return (
      <div className="mx-auto max-w-md px-6 py-20 text-center">
        <ShoppingBag className="mx-auto h-10 w-10 text-gold" />
        <h1 className="mt-4 font-display text-3xl">Sua sacola está vazia</h1>
        <Link href="/loja/" className="mt-8 inline-flex h-12 items-center rounded-full bg-bone px-6 text-sm font-semibold text-ink">
          Ver a vitrine
        </Link>
      </div>
    );

  return (
    <form onSubmit={submit} className="mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-[1.3fr_1fr] lg:gap-12">
      <div>
        <Link href="/loja/" className="flex w-fit items-center gap-1.5 text-xs text-mute hover:text-bone">
          <ArrowLeft className="h-3.5 w-3.5" /> Continuar comprando
        </Link>
        <h1 className="mt-4 font-display text-[clamp(2.2rem,5vw,3.6rem)] leading-none">
          Finalizar <span className="italic text-gold-soft">pedido</span>
        </h1>
        <p className="mt-3 max-w-md text-sm text-mute">
          Sem pagamento online: a loja confirma pelo WhatsApp, separa as peças e você paga na retirada, na entrega ou por Pix.
        </p>

        <section className="mt-10 space-y-5">
          <h2 className="label text-gold">1 · Seus dados</h2>
          <Field label="Nome" error={errors.name}>
            <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
          </Field>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Celular (WhatsApp)" error={errors.phone}>
              <input className={inputCls} value={phone} onChange={(e) => setPhone(phoneMask(e.target.value))} inputMode="tel" autoComplete="tel" placeholder="(15) 99999-9999" />
            </Field>
            <Field label="E-mail (opcional)">
              <input className={inputCls} value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" />
            </Field>
          </div>
          {!profile && (
            <p className="text-xs text-mute">
              Tem conta?{" "}
              <Link href="/entrar" className="text-gold-soft underline-offset-4 hover:underline">
                Entre
              </Link>{" "}
              para acompanhar seus pedidos em “Minha conta”.
            </p>
          )}
        </section>

        <section className="mt-10 space-y-4">
          <h2 className="label text-gold">2 · Como receber</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {(
              [
                { id: "retirada", icon: Store, title: "Retirar na loja", sub: `Grátis · ${site.address.street}` },
                { id: "entrega", icon: Truck, title: "Entrega", sub: deliveryFeeFor(subtotal, "entrega") ? `${brl(site.store.deliveryFee)} na cidade` : "Grátis neste pedido" },
              ] as const
            ).map((o) => (
              <button
                type="button"
                key={o.id}
                onClick={() => setFulfillment(o.id)}
                className={clsx("flex items-start gap-3 rounded-2xl border p-4 text-left transition", fulfillment === o.id ? "border-bone bg-bone/5" : "border-line hover:border-bone/40")}
              >
                <o.icon className={clsx("mt-0.5 h-5 w-5 shrink-0", fulfillment === o.id ? "text-bone" : "text-mute")} />
                <span>
                  <span className="block text-sm font-semibold">{o.title}</span>
                  <span className="mt-0.5 block text-xs text-mute">{o.sub}</span>
                </span>
              </button>
            ))}
          </div>
          {fulfillment === "entrega" && (
            <Field label="Endereço de entrega" error={errors.address}>
              <textarea
                className={clsx(inputCls, "h-auto min-h-24 py-3")}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Rua, número, bairro e um ponto de referência"
                maxLength={300}
              />
            </Field>
          )}
        </section>

        <section className="mt-10 space-y-4">
          <h2 className="label text-gold">3 · Pagamento</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            {(Object.keys(PAYMENTS) as PaymentMethod[]).map((k) => {
              const Icon = PAY_ICONS[k];
              return (
                <button
                  type="button"
                  key={k}
                  onClick={() => setPayment(k)}
                  className={clsx("flex items-center gap-3 rounded-2xl border p-4 text-left text-sm transition", payment === k ? "border-bone bg-bone/5" : "border-line hover:border-bone/40")}
                >
                  <Icon className={clsx("h-5 w-5 shrink-0", payment === k ? "text-bone" : "text-mute")} />
                  {k === "cartao" ? "Cartão" : PAYMENTS[k]}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-mute">
            {payment === "pix"
              ? "A chave Pix vai junto na confirmação do pedido. Mande o comprovante no WhatsApp."
              : payment === "cartao"
                ? "Débito ou crédito (até 3x) na maquininha, na retirada ou na entrega."
                : "Se precisar de troco, avise nas observações."}
          </p>
          <Field label="Observações (opcional)">
            <textarea className={clsx(inputCls, "h-auto min-h-20 py-3")} value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} placeholder="Ex.: troco para R$ 200, presente…" />
          </Field>
        </section>
      </div>

      {/* resumo */}
      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="rounded-[1.8rem] border border-line bg-coal p-6">
          <h2 className="font-display text-2xl">Resumo</h2>
          <ul className="mt-5 divide-y divide-line">
            {rows.map((r) => (
              <li key={r.productId + r.size} className="flex gap-3 py-3">
                <div className="relative h-16 w-14 shrink-0 overflow-hidden rounded-lg">
                  <ProductImage src={r.p.images[0]} alt={r.p.name} className="h-full w-full" />
                  <span className="absolute -right-0 -top-0 flex h-5 min-w-5 items-center justify-center rounded-bl-lg bg-ink px-1 text-[0.6rem] font-bold">{r.qty}</span>
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="leading-snug">{r.p.name}</p>
                  <p className="text-xs text-mute">{r.size === "Único" ? "Tamanho único" : `Tam. ${r.size}`}</p>
                  {r.qty > r.max && <p className="text-xs text-bad">{r.max ? `Só ${r.max} em estoque` : "Esgotou"}</p>}
                </div>
                <span className="text-sm tabular-nums">{brl(r.total)}</span>
              </li>
            ))}
          </ul>
          <dl className="mt-4 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-mute">Subtotal</dt>
              <dd className="tabular-nums">{brl(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-mute">{fulfillment === "entrega" ? "Entrega" : "Retirada na loja"}</dt>
              <dd className="tabular-nums">{fee ? brl(fee) : "Grátis"}</dd>
            </div>
            <div className="flex items-baseline justify-between border-t border-line pt-3">
              <dt>Total</dt>
              <dd className="font-display text-3xl tabular-nums">{brl(total)}</dd>
            </div>
          </dl>
          {fulfillment === "entrega" && <div className="mt-4"><FreeShippingBar subtotal={subtotal} /></div>}
          {fail && <p className="mt-4 rounded-xl border border-bad/30 bg-bad/10 p-3 text-sm text-bad">{fail}</p>}
          {problems.length > 0 && <p className="mt-4 text-xs text-bad">Ajuste a sacola: tem item acima do estoque.</p>}
          <button
            type="submit"
            disabled={sending || !ready || problems.length > 0}
            className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-bone text-[0.75rem] font-bold uppercase tracking-[0.18em] text-ink transition hover:bg-gold disabled:opacity-40"
          >
            {sending ? <Spinner /> : <Check className="h-4 w-4" />} Enviar pedido
          </button>
          <p className="mt-3 text-center text-[0.7rem] text-mute">Você recebe a confirmação da loja pelo WhatsApp.</p>
        </div>
      </aside>
    </form>
  );
}

function OrderDone({ order }: { order: Order }) {
  const { profile } = useApp();
  const pix = order.payment === "pix" && site.store.pixKey;
  return (
    <div className="mx-auto max-w-xl px-5">
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="overflow-hidden rounded-[2rem] border border-line bg-coal">
        <div className="paper px-7 py-9 text-center text-ink">
          <motion.span
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.15 }}
            className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-ink text-bone"
          >
            <Check className="h-7 w-7" />
          </motion.span>
          <p className="mt-5 label text-black/55">Pedido {order.code}</p>
          <h1 className="mt-2 font-display text-4xl leading-none">
            Pedido <span className="italic">recebido!</span>
          </h1>
          <p className="mx-auto mt-3 max-w-sm text-sm text-black/65">
            A loja vai conferir o estoque e te chamar no WhatsApp para confirmar. Para agilizar, mande o pedido agora:
          </p>
        </div>
        <div className="space-y-5 p-7">
          <a
            href={whatsappLink(orderMessage(order))}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-14 items-center justify-center gap-2 rounded-full bg-[#25D366] font-semibold text-ink transition hover:brightness-110"
          >
            <WhatsAppIcon className="h-5 w-5" /> Enviar pedido no WhatsApp
          </a>
          {pix && (
            <div className="rounded-2xl border border-line p-4 text-sm">
              <p className="label text-gold">Chave Pix</p>
              <p className="mt-2 select-all break-all font-mono text-bone">{site.store.pixKey}</p>
              <p className="mt-1 text-xs text-mute">Valor: {brl(order.total)} — mande o comprovante no WhatsApp.</p>
            </div>
          )}
          <ul className="divide-y divide-line text-sm">
            {order.items.map((i) => (
              <li key={i.productId + i.size} className="flex justify-between gap-3 py-2.5">
                <span>
                  {i.qty}× {i.name} <span className="text-mute">({i.size})</span>
                </span>
                <span className="tabular-nums">{brl(i.price * i.qty)}</span>
              </li>
            ))}
            <li className="flex items-baseline justify-between py-3">
              <span className="text-mute">{order.fulfillment === "entrega" ? `Total com entrega` : "Total · retirada na loja"}</span>
              <span className="font-display text-2xl tabular-nums">{brl(order.total)}</span>
            </li>
          </ul>
          <div className="grid gap-3 sm:grid-cols-2">
            <Link href="/loja/" className="flex h-12 items-center justify-center rounded-full border border-line text-sm hover:border-bone/40">
              Voltar para a loja
            </Link>
            {profile?.role === "client" ? (
              <Link href="/conta" className="flex h-12 items-center justify-center rounded-full bg-bone text-sm font-semibold text-ink">
                Meus pedidos
              </Link>
            ) : (
              <Link href="/agendar" className="flex h-12 items-center justify-center rounded-full bg-bone text-sm font-semibold text-ink">
                Agendar um corte
              </Link>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}
