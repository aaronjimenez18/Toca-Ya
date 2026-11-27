import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/** Ventana de tolerancia recomendada por Standard Webhooks. */
const TOLERANCIA_SEGUNDOS = 300;

export type ResultadoFirma =
  | { ok: true }
  | { ok: false; motivo: string };

/**
 * Verifica la firma de un webhook de pey usando el estándar
 * https://www.standardwebhooks.com/
 *
 * El secreto tiene la forma `whsec_<base64>` y la firma se calcula sobre
 * `${webhook-id}.${webhook-timestamp}.${cuerpoCrudo}` con HMAC-SHA256.
 */
export function verificarFirmaWebhook(params: {
  payload: string;
  headers: Headers;
  secret: string;
  toleranciaSegundos?: number;
}): ResultadoFirma {
  const id = params.headers.get("webhook-id");
  const timestamp = params.headers.get("webhook-timestamp");
  const firmaHeader = params.headers.get("webhook-signature");

  if (!id || !timestamp || !firmaHeader) {
    return {
      ok: false,
      motivo:
        "Faltan encabezados de firma (webhook-id, webhook-timestamp o webhook-signature).",
    };
  }

  const segundos = Number(timestamp);
  if (!Number.isInteger(segundos)) {
    return { ok: false, motivo: "El timestamp del webhook no es válido." };
  }

  const ahora = Math.floor(Date.now() / 1000);
  const tolerancia = params.toleranciaSegundos ?? TOLERANCIA_SEGUNDOS;
  if (Math.abs(ahora - segundos) > tolerancia) {
    return {
      ok: false,
      motivo: "El webhook expiró: su timestamp está fuera de la ventana permitida.",
    };
  }

  const secreto = params.secret.startsWith("whsec_")
    ? params.secret.slice("whsec_".length)
    : params.secret;
  const clave = Buffer.from(secreto, "base64");

  if (clave.length === 0) {
    return {
      ok: false,
      motivo: "El secreto del webhook está vacío o no es base64 válido.",
    };
  }

  const firmado = `${id}.${timestamp}.${params.payload}`;
  const esperada = createHmac("sha256", clave)
    .update(firmado, "utf8")
    .digest("base64");
  const esperadaBuffer = Buffer.from(esperada, "base64");

  const firmas = firmaHeader
    .split(" ")
    .map((parte) => parte.split(","))
    .filter((partes) => partes.length === 2 && partes[0] === "v1")
    .map((partes) => partes[1]);

  for (const firma of firmas) {
    const recibidaBuffer = Buffer.from(firma, "base64");
    if (
      recibidaBuffer.length === esperadaBuffer.length &&
      timingSafeEqual(recibidaBuffer, esperadaBuffer)
    ) {
      return { ok: true };
    }
  }

  return { ok: false, motivo: "La firma del webhook no coincide." };
}
