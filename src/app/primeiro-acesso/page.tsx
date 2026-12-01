"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, ShieldCheck } from "lucide-react";
import { Monogram } from "@/components/brand";
import { Field, Spinner, ease, inputCls } from "@/components/ui";
import { data } from "@/lib/data";

/**
 * Primeiro acesso: cria a conta do dono (barbeiro chefe), o perfil dele e o catálogo de serviços.
 * Só funciona uma vez — depois que a barbearia tem dono, esta página só manda para o login.
 */
export default function PrimeiroAcessoPage() {
  const [state, setState] = useState<"loading" | "open" | "done" | "error">("loading");
  const [name, setName] = useState("");
  const [nickname, setNickname] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    data
      .isSetupDone()
      .then((d) => setState(d ? "done" : "open"))
      .catch(() => setState("error"));
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) return setError("Informe seu nome.");
    if (password.length < 6) return setError("A senha precisa ter pelo menos 6 caracteres.");
    setBusy(true);
    try {
      await data.setupOwner({ name: name.trim(), nickname: nickname.trim(), email, password });
      window.location.href = "/painel/";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Algo deu errado.");
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center px-6 py-16">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease }} className="w-full max-w-md">
        <Link href="/" className="mb-8 inline-flex items-center gap-2 text-sm text-mute hover:text-bone">
          <ArrowLeft className="h-4 w-4" /> Voltar ao site
        </Link>
        <Monogram className="h-16 w-16" />
        <h1 className="mt-6 font-display text-4xl">Primeiro acesso</h1>

        {state === "loading" && <Spinner className="mt-8 text-gold" />}

        {state === "error" && (
          <p className="mt-6 rounded-2xl border border-bad/30 bg-bad/10 p-4 text-sm text-bad">
            Não consegui falar com o Firebase. Confira a configuração em <code>src/config/firebase.ts</code> e se o Firestore foi criado.
          </p>
        )}

        {state === "done" && (
          <div className="mt-6 space-y-4 text-sm text-bone/70">
            <p className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-ok" /> A barbearia já está configurada. O dono entra pelo login normal e cadastra os
              barbeiros em Painel → Equipe.
            </p>
            <Link href="/entrar" className="flex h-13 items-center justify-center rounded-full bg-gold font-semibold text-ink">
              Ir para o login
            </Link>
          </div>
        )}

        {state === "open" && (
          <>
            <p className="mt-2 text-sm text-mute">
              Crie a conta do <strong className="text-bone">dono / barbeiro chefe</strong>. Ela vê a agenda de todos, os relatórios e cadastra a equipe.
              O catálogo de serviços é criado junto. Isso só pode ser feito uma vez.
            </p>
            <form onSubmit={submit} className="mt-8 space-y-4">
              <Field label="Seu nome">
                <input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
              </Field>
              <Field label="Apelido (opcional)">
                <input className={inputCls} value={nickname} onChange={(e) => setNickname(e.target.value)} />
              </Field>
              <Field label="E-mail">
                <input className={inputCls} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
              </Field>
              <Field label="Senha">
                <input className={inputCls} type="password" required value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="new-password" />
              </Field>
              {error && <p className="rounded-xl border border-bad/30 bg-bad/10 px-4 py-2.5 text-sm text-bad">{error}</p>}
              <button disabled={busy} className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-gold font-semibold text-ink hover:bg-gold-soft disabled:opacity-60">
                {busy ? <Spinner /> : <Check className="h-4 w-4" />} Configurar a barbearia
              </button>
            </form>
          </>
        )}
      </motion.div>
    </main>
  );
}
