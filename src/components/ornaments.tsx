/**
 * Ilustrações decorativas da Gustavo Arts (desenho próprio, traço fino em creme).
 * Ficam atrás do conteúdo com opacidade baixa — dão clima de barbearia clássica sem pesar.
 */
import { clsx } from "clsx";

const G = "#d9ccb4";

/** Cadeira de barbeiro clássica. */
export function BarberChair({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 320 380" fill="none" stroke={G} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {/* encosto de cabeça */}
      <rect x="118" y="14" width="84" height="30" rx="14" strokeWidth="2" />
      <path d="M150 44 V58 M170 44 V58" strokeWidth="2" />
      {/* encosto capitonê */}
      <path d="M100 60 Q 160 50 220 60 L 230 178 Q 160 190 90 178 Z" strokeWidth="2.2" />
      <path d="M108 70 Q 160 62 212 70 L 220 170 Q 160 180 100 170 Z" strokeWidth="1" />
      {[0, 1, 2, 3].map((r) =>
        [0, 1, 2, 3, 4].map((c) => <circle key={`${r}${c}`} cx={118 + c * 21 + (r % 2) * 10} cy={86 + r * 22} r="2.2" fill={G} stroke="none" />),
      )}
      <path d="M118 86 L 139 108 L 160 86 L 181 108 L 202 86 M 128 108 L 149 130 L 170 108 L 191 130 M 118 130 L 139 152 L 160 130 L 181 152 L 202 130" strokeWidth="0.7" opacity=".6" />
      {/* braços */}
      <path d="M56 168 Q 56 152 74 152 H 100 V 182 H 70 Q 56 182 56 168 Z" strokeWidth="2" />
      <path d="M264 168 Q 264 152 246 152 H 220 V 182 H 250 Q 264 182 264 168 Z" strokeWidth="2" />
      <path d="M72 182 Q 70 206 88 214 M248 182 Q 250 206 232 214" strokeWidth="1.8" />
      {/* assento */}
      <rect x="78" y="180" width="164" height="40" rx="14" strokeWidth="2.2" />
      <path d="M90 196 H230" strokeWidth="0.9" opacity=".6" />
      {/* apoio de pés */}
      <path d="M128 220 L 112 290 H 214 L 196 220" strokeWidth="1.8" />
      <path d="M104 290 H 222 Q 230 290 230 298 Q 230 304 222 304 H 104 Q 96 304 96 298 Q 96 290 104 290 Z" strokeWidth="2" />
      <path d="M118 262 H 206 M122 246 H 200" strokeWidth="0.8" opacity=".6" />
      {/* coluna hidráulica + base */}
      <rect x="146" y="220" width="28" height="104" rx="6" strokeWidth="2" />
      <path d="M152 236 V312 M168 236 V312" strokeWidth="0.8" opacity=".6" />
      <ellipse cx="160" cy="340" rx="92" ry="18" strokeWidth="2.2" />
      <ellipse cx="160" cy="336" rx="70" ry="11" strokeWidth="1" opacity=".7" />
      {/* pedal da bomba */}
      <path d="M174 316 L 238 330 L 244 322" strokeWidth="2" />
    </svg>
  );
}

/** Brasão: tesoura e navalha cruzadas com ramos de louro. */
export function Emblem({ className }: { className?: string }) {
  const leaves = (side: 1 | -1) =>
    Array.from({ length: 9 }, (_, i) => {
      // ramo subindo pela lateral: de baixo (255°) até o alto (150°)
      const deg = 255 - i * 13;
      const a = (deg * Math.PI) / 180;
      const r = 116;
      const x = 160 + side * Math.cos(a) * r;
      const y = 160 - Math.sin(a) * r;
      const rot = side * -(deg + 90);
      return <ellipse key={i} cx={x} cy={y} rx="11" ry="4.5" transform={`rotate(${rot} ${x} ${y})`} strokeWidth="1.3" />;
    });
  return (
    <svg viewBox="0 0 320 340" fill="none" stroke={G} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      <circle cx="160" cy="160" r="150" strokeWidth="1.6" />
      <circle cx="160" cy="160" r="140" strokeWidth="0.8" strokeDasharray="2 6" />
      <circle cx="160" cy="160" r="92" strokeWidth="1.4" />
      <g opacity=".9">{leaves(1)}</g>
      <g opacity=".9">{leaves(-1)}</g>
      {/* tesoura aberta: duas lâminas com argola, cruzadas no pino */}
      {[-24, 24].map((deg) => (
        <g key={deg} transform={`rotate(${deg} 160 160)`} strokeWidth="2">
          <path d="M160 160 Q 152 120 160 78 Q 168 120 164 160" />
          <path d="M162 160 V 186" />
          <ellipse cx="162" cy="200" rx="10" ry="14" />
        </g>
      ))}
      <circle cx="161" cy="160" r="3.2" fill={G} stroke="none" />
      {/* pente atravessado */}
      <g strokeWidth="1.5" transform="translate(112 222)">
        <rect x="0" y="0" width="96" height="9" rx="3" />
        <path d="M6 9v8M12 9v8M18 9v8M24 9v8M30 9v8M36 9v8M42 9v8M48 9v6M54 9v6M60 9v6M66 9v6M72 9v6M78 9v6M84 9v6M90 9v6" />
      </g>
      {/* textos */}
      <path id="emb-top" d="M 60 160 A 100 100 0 0 1 260 160" stroke="none" />
      <path id="emb-bot" d="M 52 168 A 108 108 0 0 0 268 168" stroke="none" />
      <text fill={G} stroke="none" fontFamily="Archivo, Arial, sans-serif" fontSize="20" letterSpacing="6">
        <textPath href="#emb-top" startOffset="50%" textAnchor="middle">GUSTAVO ARTS</textPath>
      </text>
      <text fill={G} stroke="none" fontFamily="Montserrat, sans-serif" fontSize="11" letterSpacing="5">
        <textPath href="#emb-bot" startOffset="50%" textAnchor="middle">BARBER & STORE · DESDE 2012</textPath>
      </text>
      <path d="M120 318 L 160 300 L 200 318 L 160 336 Z" strokeWidth="1.4" />
    </svg>
  );
}

/** Divisória ornamental com tesoura no centro. */
export function OrnamentDivider({ className }: { className?: string }) {
  return (
    <div className={clsx("flex items-center justify-center gap-4", className)} aria-hidden>
      <span className="h-px w-24 bg-gradient-to-r from-transparent to-gold/50 sm:w-40" />
      <svg viewBox="0 0 48 24" className="h-5 w-10" fill="none" stroke={G} strokeWidth="1.4" strokeLinecap="round">
        <circle cx="8" cy="7" r="4" />
        <circle cx="8" cy="17" r="4" />
        <path d="M11 9 L40 17 M11 15 L40 7" />
      </svg>
      <span className="h-px w-24 bg-gradient-to-l from-transparent to-gold/50 sm:w-40" />
    </div>
  );
}

/** Faixa com os serviços correndo devagar (só transform — leve). */
export function ServiceBand() {
  const words = ["Degradê", "Navalhado", "Barba na toalha quente", "Camisetas da casa", "Corte social", "Moletons", "Freestyle", "Bonés", "Pomada matte", "Platinado"];
  const row = (
    <span className="flex shrink-0 items-center gap-5 pr-5">
      {words.map((w) => (
        <span key={w} className="flex items-center gap-5">
          <span className="font-display text-base italic text-bone/75 sm:text-lg">{w}</span>
          <svg viewBox="0 0 12 12" className="h-1.5 w-1.5 text-gold" aria-hidden>
            <path d="M6 0 L12 6 L6 12 L0 6 Z" fill="currentColor" />
          </svg>
        </span>
      ))}
    </span>
  );
  return (
    <div className="relative overflow-hidden border-y border-line bg-black/30 py-3" aria-hidden>
      <div className="marquee flex w-max">
        {row}
        {row}
      </div>
    </div>
  );
}
