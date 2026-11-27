import "server-only";

const BASE_URL = (
  process.env.PEY_API_BASE_URL ?? "https://api.pey.mx"
).replace(/\/$/, "");

const CONCEPTO_MAX = 40;

export class PeyError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly tipo: string | null = null,
    public readonly requestId: string | null = null
  ) {
    super(message);
    this.name = "PeyError";
  }
}

export interface QrCodiCreado {
  /** IDC del QR asignado por Banxico. */
  id: string;
  /** Payload EMVCo que hay que convertir en imagen de QR. */
  qrString: string;
  qrImage: string | null;
}

export interface PushCodiCreado {
  transactionId: string;
  codiId: string;
}

export function peyConfigurado(): boolean {
  return Boolean(process.env.PEY_API_KEY);
}

function apiKey(): string {
  const llave = process.env.PEY_API_KEY;
  if (!llave) {
    throw new PeyError(
      "PEY_API_KEY no está configurada en el servidor.",
      503,
      "NO_CONFIGURADA"
    );
  }
  return llave;
}

async function llamarPey<T>(ruta: string, cuerpo: unknown): Promise<T> {
  let respuesta: Response;

  try {
    respuesta = await fetch(`${BASE_URL}${ruta}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey()}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(20_000),
    });
  } catch (error) {
    const motivo =
      error instanceof Error && error.name === "TimeoutError"
        ? "pey tardó demasiado en responder."
        : "No se pudo conectar con pey.";
    throw new PeyError(motivo, 502, "ERROR_DE_RED");
  }

  const texto = await respuesta.text();
  let datos: unknown = null;
  try {
    datos = texto ? JSON.parse(texto) : null;
  } catch {
    // La respuesta no fue JSON; se maneja abajo.
  }

  if (!respuesta.ok) {
    const detalle = (
      datos as
        | { error?: { message?: string; type?: string; requestId?: string } }
        | null
    )?.error;

    throw new PeyError(
      detalle?.message ?? `pey respondió con el código ${respuesta.status}.`,
      respuesta.status,
      detalle?.type ?? null,
      detalle?.requestId ?? null
    );
  }

  return datos as T;
}

function validarNumRef(numRef: string) {
  if (!/^\d{1,7}$/.test(numRef)) {
    throw new PeyError(
      "La referencia debe ser numérica y tener entre 1 y 7 dígitos.",
      400,
      "NUM_REF_INVALIDO"
    );
  }
}

/**
 * Crea un Mensaje de Cobro CoDi (QR) real a través de la API de pey.
 * El QR se genera en el cliente a partir de `qrString` para no depender
 * de la generación de imágenes del lado de pey.
 */
export async function crearQrCodi(input: {
  amount: number;
  concept: string;
  expiration?: number;
  numRef: string;
  metadata?: Record<string, string | number | boolean | null>;
}): Promise<QrCodiCreado> {
  validarNumRef(input.numRef);

  const datos = await llamarPey<{
    id?: string;
    qrString?: string;
    qrImage?: string | null;
  }>("/codi/qr", {
    amount: input.amount,
    concept: input.concept.slice(0, CONCEPTO_MAX),
    expiration: input.expiration ?? 600,
    numRef: input.numRef,
    metadata: input.metadata,
    generateImage: false,
  });

  if (!datos?.id || !datos?.qrString) {
    throw new PeyError(
      "pey no devolvió un QR válido.",
      502,
      "RESPUESTA_INVALIDA"
    );
  }

  return {
    id: datos.id,
    qrString: datos.qrString,
    qrImage: datos.qrImage ?? null,
  };
}

/**
 * Envía una notificación push CoDi al teléfono del cliente.
 * Es la alternativa al escaneo del QR para la pantalla del cliente.
 */
export async function crearPushCodi(input: {
  amount: number;
  phoneNumber: string;
  concept: string;
  expiration?: number;
  numRef: string;
  metadata?: Record<string, string | number | boolean | null>;
}): Promise<PushCodiCreado> {
  validarNumRef(input.numRef);

  if (!/^\d{10}$/.test(input.phoneNumber)) {
    throw new PeyError(
      "El teléfono debe tener exactamente 10 dígitos.",
      400,
      "TELEFONO_INVALIDO"
    );
  }

  const datos = await llamarPey<{
    transactionId?: string;
    codiId?: string;
  }>("/codi/pn", {
    amount: input.amount,
    phoneNumber: input.phoneNumber,
    concept: input.concept.slice(0, CONCEPTO_MAX),
    expiration: input.expiration ?? 360,
    numRef: input.numRef,
    metadata: input.metadata,
  });

  if (!datos?.transactionId) {
    throw new PeyError(
      "pey no devolvió un identificador de notificación push.",
      502,
      "RESPUESTA_INVALIDA"
    );
  }

  return {
    transactionId: datos.transactionId,
    codiId: datos.codiId ?? "",
  };
}
