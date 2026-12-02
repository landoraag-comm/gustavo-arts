import type { Service, ServiceCategory } from "./types";

/**
 * Fotos padrão dos serviços — Unsplash (licença livre para uso comercial).
 * São provisórias: o ideal é o dono trocar por fotos dos cortes da própria Gustavo Arts em Painel → Catálogo.
 */
const u = (id: string, w = 900) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${w}&h=${Math.round(w * 0.75)}&q=70`;

const BY_ID: Record<string, string> = {
  corte: u("photo-1634480257305-7f4ca3582e6a"), // Hair Spies — corte na máquina
  degrade: u("photo-1672642150228-3fcd5826ec26"), // Redd Francisco — acabamento do degradê
  navalhado: u("photo-1599351431202-1e0f0137899a"), // Agustin Fernandez — navalha no cabelo
  "corte-tesoura": u("photo-1647140655214-e4a2d914971f"), // Nate Johnston — tesoura
  "corte-maquina": u("photo-1648221122323-572c13a31663"), // Tá Focando — máquina
  "corte-infantil": u("photo-1640301133857-c4bc5789c1bb"), // Mitchell Orr
  barba: u("photo-1599011176306-4a96f1516d4d"), // Mr Shave — barba na tesoura
  "barba-toalha": u("photo-1532710093739-9470acff878f"), // Arthur Humeau — barbear
  "barba-navalhada": u("photo-1532710093739-9470acff878f"),
  "barba-degrade": u("photo-1517832606299-7ae9b720a186"), // Nathon Oski
  "barba-aparar": u("photo-1517832606299-7ae9b720a186"),
  "corte-barba": u("photo-1503951914875-452162b0f3f1"), // Allef Vinicius — cadeira
  "degrade-barba": u("photo-1705976062088-5433328c2dcd"), // César Badilla Miranda
  "corte-barba-sobrancelha": u("photo-1503951914875-452162b0f3f1"),
  "corte-lavagem": u("photo-1672642150262-6edcbffa463e"), // Redd Francisco — lavagem
  lavagem: u("photo-1672642150262-6edcbffa463e"),
};

const BY_CATEGORY: Partial<Record<ServiceCategory, string>> = {
  corte: BY_ID.corte,
  barba: BY_ID.barba,
  combo: BY_ID["corte-barba"],
};

/** Foto do serviço: a enviada pelo dono, ou a padrão do tipo, ou nenhuma (aparece a ilustração). */
export const serviceImage = (s: Pick<Service, "id" | "category" | "image">): string | null =>
  s.image || BY_ID[s.id] || BY_CATEGORY[s.category] || null;
