"use client";

import { useMemo, useRef, useState } from "react";
import { ArrowLeft, Camera, Eye, EyeOff, ImagePlus, Link2, PackageOpen, Pencil, Plus, Search, Star, Trash2, X } from "lucide-react";
import { clsx } from "clsx";
import { data } from "@/lib/data";
import { seedProducts } from "@/lib/seed-store";
import { CATEGORIES, SIZE_PRESETS, brl, categoryLabel, totalStock } from "@/lib/store";
import { slugify } from "@/lib/booking";
import type { Product, ProductCategory } from "@/lib/types";
import { useApp } from "../providers";
import { ProductImage } from "../store/product-ui";
import { Field, Spinner, inputCls } from "../ui";
import { Empty, Modal, PageHead, Toggle, btnGhost, btnGold, selectCls } from "./kit";

/** Foto de produto: retrato 4:5, até 900 px de largura, JPEG (≈ 60–120 KB). */
async function compressProductPhoto(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error("Não consegui abrir essa imagem."));
      i.src = url;
    });
    const W = img.naturalWidth;
    const H = img.naturalHeight;
    // recorte central em 4:5
    let sw = W;
    let sh = (W * 5) / 4;
    if (sh > H) {
      sh = H;
      sw = (H * 4) / 5;
    }
    const sx = (W - sw) / 2;
    const sy = (H - sh) / 2;
    const ow = Math.min(900, Math.round(sw));
    const oh = Math.round((ow * 5) / 4);
    const c = document.createElement("canvas");
    c.width = ow;
    c.height = oh;
    c.getContext("2d")!.drawImage(img, sx, sy, sw, sh, 0, 0, ow, oh);
    return c.toDataURL("image/jpeg", 0.8);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Tamanho aproximado do produto salvo (o Firestore aceita até 1 MB por documento). */
const approxBytes = (p: Product) => JSON.stringify(p).length;
const MAX_BYTES = 950_000;
const MAX_PHOTOS = 5;

const blank = (order: number): Product => ({
  id: "",
  name: "",
  description: "",
  category: "camisetas",
  price: 0,
  compareAt: null,
  images: [],
  sizes: [...SIZE_PRESETS.Roupas.slice(1, 5)],
  stock: {},
  color: "",
  featured: false,
  active: true,
  order,
  createdAt: Date.now(),
});

export function ProductsView({ products, onChanged }: { products: Product[] | null; onChanged: () => Promise<void> }) {
  const { refreshProducts } = useApp();
  const [editing, setEditing] = useState<Product | null>(null);
  const [cat, setCat] = useState<ProductCategory | "todas">("todas");
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const list = useMemo(
    () =>
      (products ?? []).filter(
        (p) => (cat === "todas" || p.category === cat) && (!q.trim() || p.name.toLowerCase().includes(q.trim().toLowerCase())),
      ),
    [products, cat, q],
  );
  const low = (products ?? []).filter((p) => p.active && totalStock(p) <= 3);

  const reload = async () => {
    await onChanged();
    await refreshProducts();
  };

  const quick = async (p: Product, patch: Partial<Product>) => {
    setBusy(p.id);
    try {
      await data.saveProduct({ ...p, ...patch });
      await reload();
    } finally {
      setBusy(null);
    }
  };

  const importSamples = async () => {
    setBusy("import");
    try {
      for (const p of seedProducts) await data.saveProduct({ ...p, createdAt: Date.now() });
      await reload();
    } finally {
      setBusy(null);
    }
  };

  const nextOrder = (products ?? []).reduce((m, p) => Math.max(m, p.order), 0) + 1;

  return (
    <div>
      <PageHead
        eyebrow="Loja"
        title="Produtos"
        sub="O que aparece na vitrine do site. Desative para esconder sem apagar. O estoque baixa sozinho quando você confirma um pedido."
        right={
          <button onClick={() => setEditing(blank(nextOrder))} className={btnGold}>
            <Plus className="h-4 w-4" /> Novo produto
          </button>
        }
      />

      {low.length > 0 && (
        <div className="mt-6 rounded-2xl border border-warn/30 bg-warn/5 p-4 text-sm">
          <p className="font-medium text-warn">Estoque baixo</p>
          <p className="mt-1 text-bone/70">
            {low.map((p) => `${p.name} (${totalStock(p) === 0 ? "esgotado" : `${totalStock(p)} un.`})`).join(" · ")}
          </p>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-2">
        <label className="relative min-w-48 flex-1 sm:flex-none">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar produto" className={clsx(selectCls, "w-full pl-9")} />
        </label>
        <select className={selectCls} value={cat} onChange={(e) => setCat(e.target.value as ProductCategory | "todas")} aria-label="Categoria">
          <option value="todas">Todas as categorias</option>
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.plural}
            </option>
          ))}
        </select>
        <span className="text-xs text-mute">{list.length} produto(s)</span>
      </div>

      {products === null ? (
        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-36 animate-pulse rounded-2xl bg-coal" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="mt-6">
          <Empty icon={PackageOpen}>
            <p>Nenhum produto ainda.</p>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button onClick={() => setEditing(blank(1))} className={btnGold}>
                <Plus className="h-4 w-4" /> Cadastrar o primeiro
              </button>
              <button onClick={importSamples} disabled={busy === "import"} className={btnGhost}>
                {busy === "import" ? <Spinner /> : <ImagePlus className="h-4 w-4" />} Importar 10 exemplos
              </button>
            </div>
            <p className="mt-3 text-xs">Os exemplos vêm com ilustrações — depois é só trocar pelas fotos e preços reais.</p>
          </Empty>
        </div>
      ) : (
        <ul className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {list.map((p) => {
            const total = totalStock(p);
            return (
              <li key={p.id} className={clsx("flex gap-4 rounded-2xl border border-line bg-coal p-3 transition", !p.active && "opacity-55")}>
                <button onClick={() => setEditing(p)} className="relative h-28 w-[5.6rem] shrink-0 overflow-hidden rounded-xl">
                  <ProductImage src={p.images[0]} alt={p.name} className="h-full w-full" />
                  {p.featured && (
                    <span className="absolute left-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-ink/80">
                      <Star className="h-3 w-3 fill-gold text-gold" />
                    </span>
                  )}
                </button>
                <div className="flex min-w-0 flex-1 flex-col">
                  <p className="text-[0.65rem] uppercase tracking-[0.18em] text-mute">{categoryLabel(p.category)}</p>
                  <button onClick={() => setEditing(p)} className="mt-0.5 text-left text-sm font-medium leading-snug hover:text-gold">
                    {p.name}
                  </button>
                  <p className="mt-1 text-sm">
                    {brl(p.price)}
                    {p.compareAt ? <span className="ml-2 text-xs text-mute line-through">{brl(p.compareAt)}</span> : null}
                  </p>
                  <p className={clsx("mt-1 text-xs", total === 0 ? "text-bad" : total <= 3 ? "text-warn" : "text-mute")}>
                    {total === 0 ? "Esgotado" : `${total} em estoque`}
                    {p.sizes.length > 1 && total > 0 && (
                      <span className="text-mute"> · {p.sizes.map((s) => `${s} ${p.stock[s] ?? 0}`).join(" · ")}</span>
                    )}
                  </p>
                  <div className="mt-auto flex items-center gap-1 pt-2">
                    <button onClick={() => setEditing(p)} className="rounded-full p-2 text-mute hover:bg-bone/5 hover:text-bone" aria-label="Editar">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => quick(p, { active: !p.active })}
                      disabled={busy === p.id}
                      className="rounded-full p-2 text-mute hover:bg-bone/5 hover:text-bone"
                      aria-label={p.active ? "Esconder da vitrine" : "Mostrar na vitrine"}
                      title={p.active ? "Na vitrine — clique para esconder" : "Escondido — clique para mostrar"}
                    >
                      {p.active ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                    </button>
                    <button
                      onClick={() => quick(p, { featured: !p.featured })}
                      disabled={busy === p.id}
                      className="rounded-full p-2 text-mute hover:bg-bone/5 hover:text-bone"
                      aria-label="Destaque"
                      title="Destaque na página inicial"
                    >
                      <Star className={clsx("h-4 w-4", p.featured && "fill-gold text-gold")} />
                    </button>
                    {busy === p.id && <Spinner className="ml-1 text-mute" />}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editing && <ProductEditor key={editing.id || "novo"} initial={editing} all={products ?? []} onClose={() => setEditing(null)} onSaved={reload} />}
    </div>
  );
}

function ProductEditor({ initial, all, onClose, onSaved }: { initial: Product; all: Product[]; onClose: () => void; onSaved: () => Promise<void> }) {
  const isNew = !initial.id;
  const [p, setP] = useState<Product>(() => structuredClone(initial));
  const [priceTxt, setPriceTxt] = useState(initial.price ? initial.price.toFixed(2).replace(".", ",") : "");
  const [compareTxt, setCompareTxt] = useState(initial.compareAt ? initial.compareAt.toFixed(2).replace(".", ",") : "");
  const [newSize, setNewSize] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [linkMode, setLinkMode] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const set = (patch: Partial<Product>) => setP((x) => ({ ...x, ...patch }));
  const num = (t: string) => {
    const n = parseFloat(t.replace(/\./g, "").replace(",", "."));
    return Number.isFinite(n) ? Math.round(n * 100) / 100 : NaN;
  };

  const setSizes = (sizes: string[]) => {
    const stock = Object.fromEntries(sizes.map((s) => [s, p.stock[s] ?? 0]));
    set({ sizes, stock });
  };

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setErr(null);
    const room = MAX_PHOTOS - p.images.length;
    const picked = [...files].slice(0, room);
    try {
      const out = await Promise.all(picked.map(compressProductPhoto));
      set({ images: [...p.images, ...out] });
      if (files.length > room) setErr(`Máximo de ${MAX_PHOTOS} fotos por produto.`);
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Erro ao ler a foto.");
    }
  };

  const save = async () => {
    setErr(null);
    const price = num(priceTxt);
    const compareAt = compareTxt.trim() ? num(compareTxt) : null;
    if (p.name.trim().length < 2) return setErr("Dê um nome ao produto.");
    if (!Number.isFinite(price) || price <= 0) return setErr("Informe o preço (ex.: 89,90).");
    if (compareAt !== null && (!Number.isFinite(compareAt) || compareAt <= price)) return setErr("O preço “de” precisa ser maior que o preço de venda.");
    if (!p.sizes.length) return setErr("Adicione pelo menos um tamanho (ou “Único”).");
    let id = p.id;
    if (!id) {
      const base = slugify(p.name) || "produto";
      id = base;
      for (let n = 2; all.some((x) => x.id === id); n++) id = `${base}-${n}`;
    }
    const final: Product = {
      ...p,
      id,
      name: p.name.trim(),
      description: p.description?.trim() ?? "",
      color: p.color?.trim() ?? "",
      price,
      compareAt,
      stock: Object.fromEntries(p.sizes.map((s) => [s, Math.max(0, Math.floor(p.stock[s] ?? 0))])),
    };
    if (approxBytes(final) > MAX_BYTES) return setErr("As fotos estão pesadas demais juntas. Remova uma ou use fotos menores.");
    setSaving(true);
    try {
      await data.saveProduct(final);
      await onSaved();
      onClose();
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Não foi possível salvar.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setSaving(true);
    try {
      await data.deleteProduct(p.id);
      await onSaved();
      onClose();
    } catch (x) {
      setErr(x instanceof Error ? x.message : "Não foi possível apagar.");
      setSaving(false);
    }
  };

  const moveImg = (i: number, dir: -1 | 1) => {
    const imgs = [...p.images];
    const j = i + dir;
    if (j < 0 || j >= imgs.length) return;
    [imgs[i], imgs[j]] = [imgs[j], imgs[i]];
    set({ images: imgs });
  };

  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={isNew ? "Novo produto" : "Editar produto"}
      footer={
        <>
          {!isNew &&
            (confirmDel ? (
              <span className="mr-auto flex items-center gap-2 text-sm">
                Apagar de vez?
                <button onClick={remove} disabled={saving} className="rounded-full bg-bad px-3 py-1.5 text-xs font-semibold text-white">
                  Apagar
                </button>
                <button onClick={() => setConfirmDel(false)} className="text-xs text-mute">
                  Não
                </button>
              </span>
            ) : (
              <button onClick={() => setConfirmDel(true)} className="mr-auto flex items-center gap-1.5 text-sm text-mute hover:text-bad">
                <Trash2 className="h-4 w-4" /> Apagar
              </button>
            ))}
          <button onClick={onClose} className={btnGhost}>
            Cancelar
          </button>
          <button onClick={save} disabled={saving} className={btnGold}>
            {saving && <Spinner />} Salvar
          </button>
        </>
      }
    >
      <div className="space-y-6">
        {/* fotos */}
        <div>
          <p className="mb-2 text-xs font-medium uppercase tracking-[0.18em] text-mute">Fotos (a primeira é a capa)</p>
          <div className="flex flex-wrap gap-3">
            {p.images.map((src, i) => (
              <div key={i} className="group relative h-32 w-[6.4rem] overflow-hidden rounded-xl border border-line">
                <ProductImage src={src} alt="" className="h-full w-full" />
                {i === 0 && <span className="absolute left-1.5 top-1.5 rounded-full bg-ink/85 px-2 py-0.5 text-[0.55rem] font-bold uppercase tracking-wider">Capa</span>}
                <div className="absolute inset-x-0 bottom-0 flex justify-between bg-ink/80 p-1 opacity-100 transition sm:opacity-0 sm:group-hover:opacity-100">
                  <button onClick={() => moveImg(i, -1)} disabled={i === 0} aria-label="Mover para a esquerda" className="rounded p-1 disabled:opacity-30">
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => set({ images: p.images.filter((_, j) => j !== i) })} aria-label="Remover foto" className="rounded p-1 text-bad">
                    <X className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => moveImg(i, 1)} disabled={i === p.images.length - 1} aria-label="Mover para a direita" className="rounded p-1 disabled:opacity-30">
                    <ArrowLeft className="h-3.5 w-3.5 rotate-180" />
                  </button>
                </div>
              </div>
            ))}
            {p.images.length < MAX_PHOTOS && (
              <button
                type="button"
                onClick={() => file.current?.click()}
                className="flex h-32 w-[6.4rem] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line text-xs text-mute hover:border-gold/50 hover:text-bone"
              >
                <Camera className="h-5 w-5" /> Adicionar
              </button>
            )}
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-[0.7rem] text-mute">
            <span>Até {MAX_PHOTOS} fotos. Ficam em retrato (4:5) e são reduzidas automaticamente.</span>
            <button type="button" onClick={() => setLinkMode((v) => !v)} className="flex items-center gap-1 hover:text-bone">
              <Link2 className="h-3.5 w-3.5" /> Usar link
            </button>
          </div>
          {linkMode && (
            <input
              className="mt-2 h-10 w-full rounded-xl border border-line bg-graphite px-3 text-sm outline-none focus:border-gold/60"
              placeholder="Cole o link da foto e aperte Enter"
              onKeyDown={(e) => {
                const v = (e.target as HTMLInputElement).value.trim();
                if (e.key === "Enter" && v) {
                  e.preventDefault();
                  if (p.images.length < MAX_PHOTOS) set({ images: [...p.images, v] });
                  (e.target as HTMLInputElement).value = "";
                }
              }}
            />
          )}
          <input
            ref={file}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nome">
            <input className={inputCls} value={p.name} onChange={(e) => set({ name: e.target.value })} placeholder="Camiseta Script Preta" maxLength={80} />
          </Field>
          <Field label="Categoria">
            <select className={clsx(inputCls, "pr-3")} value={p.category} onChange={(e) => set({ category: e.target.value as ProductCategory })}>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.plural}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Preço (R$)">
            <input className={inputCls} value={priceTxt} onChange={(e) => setPriceTxt(e.target.value)} inputMode="decimal" placeholder="89,90" />
          </Field>
          <Field label="Preço “de” (opcional, promoção)">
            <input className={inputCls} value={compareTxt} onChange={(e) => setCompareTxt(e.target.value)} inputMode="decimal" placeholder="119,90" />
          </Field>
          <Field label="Cor (opcional)">
            <input className={inputCls} value={p.color ?? ""} onChange={(e) => set({ color: e.target.value })} placeholder="Preta" maxLength={40} />
          </Field>
          <div className="flex items-end gap-6 pb-2">
            <label className="flex items-center gap-3 text-sm">
              <Toggle on={p.active} onChange={(v) => set({ active: v })} label="Na vitrine" /> Na vitrine
            </label>
            <label className="flex items-center gap-3 text-sm">
              <Toggle on={!!p.featured} onChange={(v) => set({ featured: v })} label="Destaque" /> Destaque
            </label>
          </div>
        </div>

        <Field label="Descrição">
          <textarea
            className={clsx(inputCls, "h-auto min-h-24 py-3")}
            value={p.description ?? ""}
            onChange={(e) => set({ description: e.target.value })}
            placeholder="Tecido, modelagem, detalhes da estampa…"
            maxLength={1200}
          />
        </Field>

        {/* tamanhos e estoque */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-mute">Tamanhos e estoque</p>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(SIZE_PRESETS).map(([k, v]) => (
                <button key={k} type="button" onClick={() => setSizes(k === "Roupas" ? v.slice(1, 5) : k === "Calças" ? v.slice(1, 5) : v)} className="rounded-full border border-line px-3 py-1 text-xs hover:border-gold/50">
                  {k}
                </button>
              ))}
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {p.sizes.map((s) => (
              <div key={s} className="relative rounded-xl border border-line bg-graphite p-2">
                <button
                  type="button"
                  onClick={() => setSizes(p.sizes.filter((x) => x !== s))}
                  aria-label={`Remover ${s}`}
                  className="absolute right-1 top-1 rounded-full p-0.5 text-mute hover:text-bad"
                >
                  <X className="h-3 w-3" />
                </button>
                <p className="text-center text-xs font-semibold">{s}</p>
                <input
                  type="number"
                  min={0}
                  inputMode="numeric"
                  aria-label={`Estoque ${s}`}
                  value={p.stock[s] ?? 0}
                  onChange={(e) => set({ stock: { ...p.stock, [s]: Math.max(0, parseInt(e.target.value || "0", 10)) } })}
                  className="mt-1 h-9 w-full rounded-lg border border-line bg-coal text-center text-sm tabular-nums outline-none focus:border-gold/60"
                />
              </div>
            ))}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const v = newSize.trim().toUpperCase();
                if (v && !p.sizes.includes(v)) setSizes([...p.sizes, v]);
                setNewSize("");
              }}
              className="flex flex-col rounded-xl border border-dashed border-line p-2"
            >
              <input value={newSize} onChange={(e) => setNewSize(e.target.value)} placeholder="+ tam." className="h-6 w-full bg-transparent text-center text-xs outline-none" maxLength={8} />
              <button type="submit" className="mt-1 h-9 rounded-lg text-xs text-mute hover:text-bone">
                Adicionar
              </button>
            </form>
          </div>
          <p className="mt-2 text-xs text-mute">Total: {p.sizes.reduce((s, z) => s + (p.stock[z] ?? 0), 0)} peças. Tamanho com 0 aparece riscado na vitrine.</p>
        </div>

        {err && <p className="rounded-xl border border-bad/30 bg-bad/10 p-3 text-sm text-bad">{err}</p>}
      </div>
    </Modal>
  );
}
