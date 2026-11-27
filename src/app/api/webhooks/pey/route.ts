import type { NextRequest } from "next/server";
import {
  marcarPagado,
  obtenerCobroPorNumRef,
  obtenerCobroPorPeyId,
  registrarEventoWebhook,
} from "@/lib/almacen";
import { verificarFirmaWebhook } from "@/lib/webhook-firma";

const TIPOS = new Set([
  "codi.qr.payment_received",
  "codi.pn.payment_received",
]);

interface EventoPey {
  type?: unknown;
  amount?: unknown;
  codiQrId?: unknown;
  numRef?: unknown;
  transactionId?: unknown;
  datePaid?: unknown;
}

/**
 * Endpoint público que recibe los webhooks de pey.
 *
 * 1. Verifica la firma Standard Webhooks con PEY_WEBHOOK_SECRET.
 * 2. Casa el pago por `codiQrId` (QR) o `numRef` (push).
 * 3. Marca el cobro como pagado y registra el evento para idempotencia.
 */
export async function POST(request: NextRequest) {
  const secreto = process.env.PEY_WEBHOOK_SECRET;

  if (!secreto) {
    console.error("[tocaya] PEY_WEBHOOK_SECRET no está configurado.");
    return Response.json(
      { error: "El webhook no está configurado en el servidor." },
      { status: 503 }
    );
  }

  const cuerpo = await request.text();
  const firma = verificarFirmaWebhook({
    payload: cuerpo,
    headers: request.headers,
    secret: secreto,
  });

  if (!firma.ok) {
    console.warn(`[tocaya] Webhook rechazado: ${firma.motivo}`);
    return Response.json({ error: firma.motivo }, { status: 401 });
  }

  let evento: EventoPey;
  try {
    evento = JSON.parse(cuerpo) as EventoPey;
  } catch {
    return Response.json({ error: "JSON inválido." }, { status: 400 });
  }

  const tipo = typeof evento.type === "string" ? evento.type : "";

  if (!TIPOS.has(tipo)) {
    return Response.json({ ok: true, ignorado: tipo || "sin tipo" });
  }

  if (
    typeof evento.transactionId !== "string" ||
    evento.transactionId.length === 0 ||
    typeof evento.amount !== "number" ||
    !Number.isFinite(evento.amount)
  ) {
    return Response.json(
      { error: "El evento no trae transactionId o amount válidos." },
      { status: 400 }
    );
  }

  const referencia =
    tipo === "codi.qr.payment_received" ? evento.codiQrId : evento.numRef;

  if (typeof referencia !== "string" || referencia.length === 0) {
    return Response.json(
      { error: "El evento no trae la referencia del cobro." },
      { status: 400 }
    );
  }

  const webhookId = request.headers.get("webhook-id");
  if (!webhookId) {
    return Response.json({ error: "Falta webhook-id." }, { status: 400 });
  }

  try {
    const cobro =
      tipo === "codi.qr.payment_received"
        ? await obtenerCobroPorPeyId(referencia)
        : await obtenerCobroPorNumRef(referencia);

    if (!cobro) {
      // 404 para que pey reintente: puede ser una carrera de escritura.
      console.warn(
        `[tocaya] Webhook ${tipo} sin cobro asociado: ${referencia}`
      );
      return Response.json(
        { error: "Cobro no encontrado." },
        { status: 404 }
      );
    }

    const fecha =
      typeof evento.datePaid === "number" && Number.isFinite(evento.datePaid)
        ? new Date(evento.datePaid * 1000)
        : new Date();

    const resultado = await marcarPagado({
      cobroId: cobro.id,
      transactionId: evento.transactionId,
      montoRecibido: evento.amount,
      fechaPago: fecha,
    });

    const nuevo = await registrarEventoWebhook(webhookId, tipo, evento);

    console.log(
      `[tocaya] Webhook ${tipo} → ${resultado.resultado} (cobro ${cobro.id})`
    );

    return Response.json({
      ok: true,
      resultado: resultado.resultado,
      duplicado: !nuevo,
    });
  } catch (error) {
    console.error("[tocaya] Error al procesar el webhook:", error);
    return Response.json(
      { error: "No se pudo procesar el webhook." },
      { status: 500 }
    );
  }
}
