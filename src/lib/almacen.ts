import "server-only";
import { randomUUID } from "node:crypto";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type {
  Cobro,
  EstadoCobro,
  MetodoPago,
  RegistroContingencia,
} from "./types";

const LIMITE_LISTA = 30;

/**
 * La URL se usa solo en el servidor. Aceptamos el nombre privado como
 * principal y el público por compatibilidad con despliegues anteriores.
 */
function urlSupabase(): string | undefined {
  return (
    process.env.NEXT_PRIVATE_SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    process.env.SUPABASE_URL
  );
}

/**
 * La app funciona con Supabase cuando hay credenciales. Sin ellas usa un
 * almacén en memoria, útil para desarrollo local y para las pruebas, pero
 * NO persistente entre invocaciones de un servidor serverless.
 */
export function almacenConfigurado(): boolean {
  return Boolean(urlSupabase() && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

let clienteSupabase: SupabaseClient | null = null;

function supabase(): SupabaseClient {
  const url = urlSupabase();
  const llave = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !llave) {
    throw new Error("Supabase no está configurado.");
  }

  if (!clienteSupabase) {
    clienteSupabase = createClient(url, llave, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return clienteSupabase;
}

interface EstadoMemoria {
  cobros: Map<string, Cobro>;
  webhooks: Set<string>;
  contingencias: RegistroContingencia[];
}

const globalConAlmacen = globalThis as typeof globalThis & {
  __tocayaAlmacen?: EstadoMemoria;
};

function memoria(): EstadoMemoria {
  if (!globalConAlmacen.__tocayaAlmacen) {
    globalConAlmacen.__tocayaAlmacen = {
      cobros: new Map(),
      webhooks: new Set(),
      contingencias: [],
    };
  }
  return globalConAlmacen.__tocayaAlmacen;
}

function redondear(monto: number): number {
  return Math.round(monto * 100) / 100;
}

function filaACobro(fila: Record<string, unknown>): Cobro {
  return {
    id: String(fila.id),
    puesto_id: String(fila.puesto_id),
    monto: Number(fila.monto),
    concepto: String(fila.concepto),
    estado: fila.estado as EstadoCobro,
    creado_en: String(fila.creado_en),
    pagado_en: fila.pagado_en ? String(fila.pagado_en) : null,
    transaction_id: fila.transaction_id
      ? String(fila.transaction_id)
      : null,
    metodo: (fila.metodo as MetodoPago) ?? "codi",
    qr_url: fila.qr_url ? String(fila.qr_url) : null,
    qr_string: fila.qr_string ? String(fila.qr_string) : null,
    pey_qr_id: fila.pey_qr_id ? String(fila.pey_qr_id) : null,
    pey_push_id: fila.pey_push_id ? String(fila.pey_push_id) : null,
    num_ref: fila.num_ref ? String(fila.num_ref) : null,
    monto_recibido:
      fila.monto_recibido === null || fila.monto_recibido === undefined
        ? null
        : Number(fila.monto_recibido),
  };
}

/* ------------------------------------------------------------------ */
/* Cobros                                                              */
/* ------------------------------------------------------------------ */

async function generarNumRef(): Promise<string> {
  for (let intento = 0; intento < 10; intento++) {
    const ref = String(
      Math.floor(1_000_000 + Math.random() * 9_000_000)
    );
    if (!(await obtenerCobroPorNumRef(ref))) return ref;
  }
  throw new Error("No se pudo generar una referencia única para el cobro.");
}

export async function crearCobroServidor(input: {
  puestoId: string;
  monto: number;
  concepto: string;
}): Promise<Cobro> {
  const numRef = await generarNumRef();

  const cobro: Cobro = {
    id: randomUUID(),
    puesto_id: input.puestoId,
    monto: redondear(input.monto),
    concepto: input.concepto,
    estado: "pendiente",
    creado_en: new Date().toISOString(),
    pagado_en: null,
    transaction_id: null,
    metodo: "codi",
    qr_url: null,
    qr_string: null,
    pey_qr_id: null,
    pey_push_id: null,
    num_ref: numRef,
    monto_recibido: null,
  };

  if (!almacenConfigurado()) {
    memoria().cobros.set(cobro.id, cobro);
    return cobro;
  }

  const { data, error } = await supabase()
    .from("cobros")
    .insert(cobro)
    .select("*")
    .single();

  if (error) {
    throw new Error(`No se pudo guardar el cobro: ${error.message}`);
  }

  return filaACobro(data as Record<string, unknown>);
}

export async function actualizarQrCobro(
  id: string,
  qr: { qrString: string; peyQrId: string }
): Promise<Cobro> {
  if (!almacenConfigurado()) {
    const actual = memoria().cobros.get(id);
    if (!actual) throw new Error("Cobro no encontrado.");

    const actualizado: Cobro = {
      ...actual,
      qr_string: qr.qrString,
      pey_qr_id: qr.peyQrId,
    };
    memoria().cobros.set(id, actualizado);
    return actualizado;
  }

  const { data, error } = await supabase()
    .from("cobros")
    .update({ qr_string: qr.qrString, pey_qr_id: qr.peyQrId })
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw new Error(`No se pudo guardar el QR: ${error.message}`);
  }

  return filaACobro(data as Record<string, unknown>);
}

export async function actualizarPushCobro(
  id: string,
  pushId: string
): Promise<void> {
  if (!almacenConfigurado()) {
    const actual = memoria().cobros.get(id);
    if (actual) {
      memoria().cobros.set(id, { ...actual, pey_push_id: pushId });
    }
    return;
  }

  const { error } = await supabase()
    .from("cobros")
    .update({ pey_push_id: pushId })
    .eq("id", id);

  if (error) {
    throw new Error(`No se pudo guardar el push: ${error.message}`);
  }
}

export async function obtenerCobro(id: string): Promise<Cobro | null> {
  if (!almacenConfigurado()) {
    return memoria().cobros.get(id) ?? null;
  }

  const { data, error } = await supabase()
    .from("cobros")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`No se pudo leer el cobro: ${error.message}`);
  }

  return data ? filaACobro(data as Record<string, unknown>) : null;
}

export async function obtenerCobroPorPeyId(
  peyId: string
): Promise<Cobro | null> {
  if (!almacenConfigurado()) {
    for (const cobro of memoria().cobros.values()) {
      if (cobro.pey_qr_id === peyId) return cobro;
    }
    return null;
  }

  const { data, error } = await supabase()
    .from("cobros")
    .select("*")
    .eq("pey_qr_id", peyId)
    .maybeSingle();

  if (error) {
    throw new Error(`No se pudo buscar el QR: ${error.message}`);
  }

  return data ? filaACobro(data as Record<string, unknown>) : null;
}

export async function obtenerCobroPorNumRef(
  numRef: string
): Promise<Cobro | null> {
  if (!almacenConfigurado()) {
    for (const cobro of memoria().cobros.values()) {
      if (cobro.num_ref === numRef) return cobro;
    }
    return null;
  }

  const { data, error } = await supabase()
    .from("cobros")
    .select("*")
    .eq("num_ref", numRef)
    .maybeSingle();

  if (error) {
    throw new Error(`No se pudo buscar la referencia: ${error.message}`);
  }

  return data ? filaACobro(data as Record<string, unknown>) : null;
}

export async function listarCobros(puestoId: string): Promise<Cobro[]> {
  if (!almacenConfigurado()) {
    return [...memoria().cobros.values()]
      .filter((cobro) => cobro.puesto_id === puestoId)
      .sort((a, b) => b.creado_en.localeCompare(a.creado_en))
      .slice(0, LIMITE_LISTA);
  }

  const { data, error } = await supabase()
    .from("cobros")
    .select("*")
    .eq("puesto_id", puestoId)
    .order("creado_en", { ascending: false })
    .limit(LIMITE_LISTA);

  if (error) {
    throw new Error(`No se pudieron listar los cobros: ${error.message}`);
  }

  return (data ?? []).map((fila) =>
    filaACobro(fila as Record<string, unknown>)
  );
}

export async function cancelarCobroServidor(
  id: string
): Promise<Cobro | null> {
  if (!almacenConfigurado()) {
    const actual = memoria().cobros.get(id);
    if (!actual) return null;
    if (actual.estado !== "pendiente") return actual;

    const actualizado: Cobro = { ...actual, estado: "cancelado" };
    memoria().cobros.set(id, actualizado);
    return actualizado;
  }

  const { data, error } = await supabase()
    .from("cobros")
    .update({ estado: "cancelado" })
    .eq("id", id)
    .eq("estado", "pendiente")
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(`No se pudo cancelar el cobro: ${error.message}`);
  }

  if (!data) return obtenerCobro(id);
  return filaACobro(data as Record<string, unknown>);
}

/** Cancela el cobro pendiente anterior de un puesto (uno solo a la vez). */
export async function cancelarPendientesServidor(
  puestoId: string
): Promise<void> {
  if (!almacenConfigurado()) {
    for (const cobro of memoria().cobros.values()) {
      if (cobro.puesto_id === puestoId && cobro.estado === "pendiente") {
        memoria().cobros.set(cobro.id, { ...cobro, estado: "cancelado" });
      }
    }
    return;
  }

  const { error } = await supabase()
    .from("cobros")
    .update({ estado: "cancelado" })
    .eq("puesto_id", puestoId)
    .eq("estado", "pendiente");

  if (error) {
    throw new Error(`No se pudieron cancelar los cobros: ${error.message}`);
  }
}

/** Confirmación manual del demo, sin webhook de pey. */
export async function pagarDemoServidor(
  id: string,
  transactionId: string
): Promise<Cobro | null> {
  const cobro = await obtenerCobro(id);
  if (!cobro || cobro.estado !== "pendiente") return cobro;

  const { cobro: pagado } = await marcarPagado({
    cobroId: id,
    transactionId,
    montoRecibido: cobro.monto,
    fechaPago: new Date(),
  });

  return pagado;
}

export type ResultadoPago =
  | "pagado"
  | "duplicado"
  | "pago_extra"
  | "no_encontrado";

/**
 * Marca un cobro como pagado. Es idempotente por `transactionId` y detecta
 * pagos extra al mismo QR (CoDi permite pagar un QR más de una vez).
 */
export async function marcarPagado(input: {
  cobroId: string;
  transactionId: string;
  montoRecibido: number;
  fechaPago: Date;
}): Promise<{ resultado: ResultadoPago; cobro: Cobro | null }> {
  const cobro = await obtenerCobro(input.cobroId);
  if (!cobro) return { resultado: "no_encontrado", cobro: null };

  if (cobro.estado === "pagado") {
    if (cobro.transaction_id === input.transactionId) {
      return { resultado: "duplicado", cobro };
    }

    console.warn(
      `[tocaya] Pago extra en el cobro ${cobro.id}: ${input.transactionId}. ` +
        "El QR de CoDi puede pagarse más de una vez; revisa si hace falta devolver."
    );
    return { resultado: "pago_extra", cobro };
  }

  const cambios = {
    estado: "pagado" as const,
    pagado_en: input.fechaPago.toISOString(),
    transaction_id: input.transactionId,
    monto_recibido: redondear(input.montoRecibido),
  };

  if (!almacenConfigurado()) {
    const actual = memoria().cobros.get(cobro.id);
    if (!actual) return { resultado: "no_encontrado", cobro: null };

    const actualizado: Cobro = { ...actual, ...cambios };
    memoria().cobros.set(cobro.id, actualizado);
    return { resultado: "pagado", cobro: actualizado };
  }

  const { data, error } = await supabase()
    .from("cobros")
    .update(cambios)
    .eq("id", cobro.id)
    .eq("estado", "pendiente")
    .select("*")
    .maybeSingle();

  if (error) {
    throw new Error(`No se pudo marcar el pago: ${error.message}`);
  }

  if (!data) {
    // Otro webhook ganó la carrera de actualización.
    const actual = await obtenerCobro(cobro.id);
    const resultado =
      actual?.transaction_id === input.transactionId
        ? "duplicado"
        : "pago_extra";
    return { resultado, cobro: actual };
  }

  return {
    resultado: "pagado",
    cobro: filaACobro(data as Record<string, unknown>),
  };
}

/* ------------------------------------------------------------------ */
/* Webhooks (idempotencia)                                             */
/* ------------------------------------------------------------------ */

/** Devuelve true si el evento es nuevo; false si ya se había procesado. */
export async function registrarEventoWebhook(
  webhookId: string,
  tipo: string,
  payload: unknown
): Promise<boolean> {
  if (!almacenConfigurado()) {
    const estado = memoria();
    if (estado.webhooks.has(webhookId)) return false;
    estado.webhooks.add(webhookId);
    return true;
  }

  const { error } = await supabase()
    .from("webhook_eventos")
    .insert({ webhook_id: webhookId, tipo, payload });

  if (error) {
    if (error.code === "23505") return false;
    throw new Error(`No se pudo registrar el webhook: ${error.message}`);
  }

  return true;
}

/* ------------------------------------------------------------------ */
/* Contingencia                                                        */
/* ------------------------------------------------------------------ */

export async function listarContingencias(
  puestoId: string
): Promise<RegistroContingencia[]> {
  if (!almacenConfigurado()) {
    return memoria()
      .contingencias.filter((registro) => registro.puesto_id === puestoId)
      .sort((a, b) => b.inicio.localeCompare(a.inicio));
  }

  const { data, error } = await supabase()
    .from("contingencias")
    .select("*")
    .eq("puesto_id", puestoId)
    .order("inicio", { ascending: false });

  if (error) {
    throw new Error(
      `No se pudieron listar las contingencias: ${error.message}`
    );
  }

  return (data ?? []).map((fila) => ({
    id: String(fila.id),
    puesto_id: String(fila.puesto_id),
    inicio: String(fila.inicio),
    fin: fila.fin ? String(fila.fin) : null,
    motivo: String(fila.motivo),
    cobros: Number(fila.cobros),
    total: Number(fila.total),
  }));
}

export async function registrarContingencia(input: {
  puestoId: string;
  motivo: string;
  cobros: number;
  total: number;
}): Promise<RegistroContingencia> {
  const registro: RegistroContingencia = {
    id: randomUUID(),
    puesto_id: input.puestoId,
    inicio: new Date().toISOString(),
    fin: null,
    motivo: input.motivo,
    cobros: input.cobros,
    total: redondear(input.total),
  };

  if (!almacenConfigurado()) {
    memoria().contingencias.unshift(registro);
    return registro;
  }

  const { data, error } = await supabase()
    .from("contingencias")
    .insert(registro)
    .select("*")
    .single();

  if (error) {
    throw new Error(
      `No se pudo guardar la contingencia: ${error.message}`
    );
  }

  return {
    id: String(data.id),
    puesto_id: String(data.puesto_id),
    inicio: String(data.inicio),
    fin: data.fin ? String(data.fin) : null,
    motivo: String(data.motivo),
    cobros: Number(data.cobros),
    total: Number(data.total),
  };
}
