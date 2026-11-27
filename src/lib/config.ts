import type { Puesto } from "./types";

export const PUESTO_DEMO: Puesto = {
  id: "don-chente",
  nombre: "Taquería Don Chente",
  emoji: "🌮",
  giro: "Tacos y quesadillas",
};

export const PUESTOS: Puesto[] = [
  PUESTO_DEMO,
  {
    id: "verduras-lupita",
    nombre: "Verduras Lupita",
    emoji: "🥬",
    giro: "Fruta y verdura",
  },
];

export function buscarPuesto(id: string): Puesto | undefined {
  return PUESTOS.find((puesto) => puesto.id === id);
}
