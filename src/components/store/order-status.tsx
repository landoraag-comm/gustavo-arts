import { clsx } from "clsx";
import { ORDER_STATUS } from "@/lib/store";
import type { OrderStatus } from "@/lib/types";

const TONE = {
  warn: "border-warn/30 bg-warn/10 text-warn",
  gold: "border-gold/30 bg-gold/10 text-gold",
  ok: "border-ok/30 bg-ok/10 text-ok",
  bad: "border-bad/30 bg-bad/10 text-bad",
  mute: "border-line text-mute",
};

export function OrderStatusChip({ status, className }: { status: OrderStatus; className?: string }) {
  const s = ORDER_STATUS[status];
  return (
    <span className={clsx("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.68rem] font-semibold", TONE[s.tone], className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {s.short}
    </span>
  );
}
