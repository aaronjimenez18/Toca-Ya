"use client";

import type { Cobro, RegistroContingencia } from "./types";

const CLAVE_COBROS = "tocaya:cobros:v1";
const CLAVE_CONTINGENCIA = "tocaya:contingencia:v1";
const CANAL = "tocaya-cambios";

type Escucha = () => void;

const escuchas = new Set<Escucha>();
let canal: BroadcastChannel | null = null;

function obtenerCanal(): BroadcastChannel | null {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") {
    return null;
  }
  if (!canal) {
    canal = new BroadcastChannel(CANAL);
    canal.addEventListener("message", () => {
      for (const escucha of escuchas) escucha();
    });
  }
  return canal;
}

function notificarLocalYRemoto() {
  for (const escucha of escuchas) escucha();
  obtenerCanal()?.postMessage({ tipo: "cambio" });
}

function leerJSON<T>(clave: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const crudo = window.localStorage.getItem(clave);
    if (!crudo) return [];
    const valor: unknown = JSON.parse(crudo);
    return Array.isArray(valor) ? (valor as T[]) : [];
  } catch {
    return [];
  }
}

function guardarJSON<T>(clave: string, valor: T[]) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(clave, JSON.stringify(valor));
}

/* ------------------------------------------------------------------ */
/* Cobros                                                              */
/* ------------------------------------------------------------------ */

export function listarCobros(puestoId: string): Cobro[] {
  return leerJSON<Cobro>(CLAVE_COBROS)
    .filter((cobro) => cobro.puesto_id === puestoId)
    .sort((a, b) => b.creado_en.localeCompare(a.creado_en));
}

export function crearCobro(
  puestoId: string,
  monto: number,
  concepto = "Venta en puesto"
): Cobro {
  const cobros = leerJSON<Cobro>(CLAVE_COBROS);

  // Solo puede haber un cobro pendiente por puesto: el anterior se cancela.
  const actualizados = cobros.map((cobro) =>
    cobro.puesto_id === puestoId && cobro.estado === "pendiente"
      ? { ...cobro, estado: "cancelado" as const }
      : cobro
  );

  const nuevo: Cobro = {
    id: generarId(),
    puesto_id: puestoId,
    monto: Math.round(monto * 100) / 100,
    concepto,
    estado: "pendiente",
    creado_en: new Date().toISOString(),
    pagado_en: null,
    transaction_id: null,
    metodo: "codi",
    qr_url: null,
    qr_string: null,
    pey_qr_id: null,
    pey_push_id: null,
    num_ref: null,
    monto_recibido: null,
  };

  guardarJSON(CLAVE_COBROS, [nuevo, ...actualizados]);
  notificarLocalYRemoto();
  return nuevo;
}

export function pagarCobro(cobroId: string, transactionId: string | null = null) {
  const cobros = leerJSON<Cobro>(CLAVE_COBROS).map((cobro) =>
    cobro.id === cobroId
      ? {
          ...cobro,
          estado: "pagado" as const,
          pagado_en: new Date().toISOString(),
          transaction_id: transactionId ?? cobro.transaction_id,
        }
      : cobro
  );
  guardarJSON(CLAVE_COBROS, cobros);
  notificarLocalYRemoto();
}

export function cancelarCobro(cobroId: string) {
  const cobros = leerJSON<Cobro>(CLAVE_COBROS).map((cobro) =>
    cobro.id === cobroId ? { ...cobro, estado: "cancelado" as const } : cobro
  );
  guardarJSON(CLAVE_COBROS, cobros);
  notificarLocalYRemoto();
}

/** Se suscribe a los cambios de cobros de un puesto. Devuelve la función para desuscribirse. */
export function suscribirCobros(
  puestoId: string,
  alCambiar: (cobros: Cobro[]) => void
): () => void {
  const emitir = () => alCambiar(listarCobros(puestoId));
  const escucha: Escucha = emitir;

  escuchas.add(escucha);
  obtenerCanal();
  emitir();

  return () => {
    escuchas.delete(escucha);
  };
}

/* ------------------------------------------------------------------ */
/* Contingencia                                                        */
/* ------------------------------------------------------------------ */

export function listarContingencias(puestoId: string): RegistroContingencia[] {
  return leerJSON<RegistroContingencia>(CLAVE_CONTINGENCIA)
    .filter((registro) => registro.puesto_id === puestoId)
    .sort((a, b) => b.inicio.localeCompare(a.inicio));
}

export function registrarContingencia(
  registro: Omit<RegistroContingencia, "id" | "inicio" | "fin">
): RegistroContingencia {
  const registros = leerJSON<RegistroContingencia>(CLAVE_CONTINGENCIA);
  const nuevo: RegistroContingencia = {
    ...registro,
    id: generarId(),
    inicio: new Date().toISOString(),
    fin: null,
  };
  guardarJSON(CLAVE_CONTINGENCIA, [nuevo, ...registros]);
  notificarLocalYRemoto();
  return nuevo;
}

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

function generarId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `cobro-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
