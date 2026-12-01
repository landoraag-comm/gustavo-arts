"use client";

import Link from "next/link";
import { clsx } from "clsx";
import { RollText } from "./fx";

/** CTA principal: pílula, texto que rola e preenchimento dourado no hover. */
export function LuxLink({
  href,
  children,
  variant = "solid",
  className,
}: {
  href: string;
  children: string;
  variant?: "solid" | "outline";
  className?: string;
  cursor?: string;
}) {
  return (
    <Link
      href={href}
      className={clsx(
        "group relative inline-flex h-14 items-center overflow-hidden rounded-full px-9 text-[0.76rem] font-medium uppercase tracking-[0.2em] transition-colors duration-300",
        variant === "solid" ? "bg-bone text-ink" : "border border-bone/25 text-bone hover:text-ink",
        className,
      )}
    >
      <span className="absolute inset-0 translate-y-[101%] bg-gold-soft transition-transform duration-300 ease-out group-hover:translate-y-0" />
      <span className="relative">
        <RollText>{children}</RollText>
      </span>
    </Link>
  );
}
