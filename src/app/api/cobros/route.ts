import type { NextRequest } from "next/server";
import {
  actualizarQrCobro,
  cancelarCobroServidor,
  crearCobroServidor,
  listarCobros,
} from "@/lib/almacen";
import { crearQrCodi, PeyError, peyConfigurado } from "@/lib/pey";

const PUESTO_ID = /^[a-z0-9-]{1,64}$/;
const CONCEPTO_MAX = 40;

export async function GET(request: NextRequest) {
  const puestoId = request.nextUrl.searchParams.get("puestoId") ?? "";

  if (!PUESTO_ID.test(puestoId)) {
    return Response.json({ error: "puestoId inválido." }, { status: 400 });
  }

  try {
    return Response.json(await listarCobros(puestoId));
  } catch (error) {
    console.error("[tocaya] Error al listar cobros:", error);
    return Response.json(
      { error: "No se pudieron cargar los cobros." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  let cuerpo: unknown;

  try {
    cuerpo = await request.json();
  } catch {
    return Response.json(
      { error: "El cuerpo de la petición debe ser JSON." },
      { status: 400 }
    );
  }

  const datos = cuerpo as {
    puestoId?: unknown;
    monto?: unknown;
    concepto?: unknown;
  };

  const puestoId = typeof datos.puestoId === "string" ? datos.puestoId : "";
  const monto = Number(datos.monto);
  const concepto =
    typeof datos.concepto === "string" && datos.concepto.trim().length > 0
      ? datos.concepto.trim().slice(0, CONCEPTO_MAX)
      : "Venta en puesto";

  if (!PUESTO_ID.test(puestoId)) {
    return Response.json({ error: "puestoId inválido." }, { status: 400 });
  }

  if (!Number.isFinite(monto) || monto <= 0 || monto > 999_999.99) {
    return Response.json(
      { error: "El monto debe ser mayor a 0 y menor a 1,000,000." },
      { status: 400 }
    );
  }

  if (!peyConfigurado()) {
    return Response.json(
      {
        error:
          "La integración con pey no está configurada en este servidor. " +
          "Agrega PEY_API_KEY en .env.local para cobrar con CoDi real.",
        codigo: "PEY_NO_CONFIGURADO",
      },
      { status: 503 }
    );
  }

  let cobro;

  try {
    cobro = await crearCobroServidor({ puestoId, monto, concepto });
  } catch (error) {
    console.error("[tocaya] Error al guardar el cobro:", error);
    return Response.json(
      { error: "No se pudo guardar el cobro en la base de datos." },
      { status: 500 }
    );
  }

  if (!cobro.num_ref) {
    await cancelarCobroServidor(cobro.id).catch(() => undefined);
    return Response.json(
      { error: "El cobro no tiene una referencia numérica." },
      { status: 500 }
    );
  }

  try {
    const qr = await crearQrCodi({
      amount: monto,
      concept: concepto,
      expiration: 600,
      numRef: cobro.num_ref,
      metadata: { cobroId: cobro.id },
    });

    const actualizado = await actualizarQrCobro(cobro.id, {
      qrString: qr.qrString,
      peyQrId: qr.id,
    });

    return Response.json(actualizado, { status: 201 });
  } catch (error) {
    // El cobro no debe quedarse pendiente si pey no pudo generar el QR.
    await cancelarCobroServidor(cobro.id).catch(() => undefined);

    console.error("[tocaya] Error al crear el QR CoDi:", error);

    const esPey = error instanceof PeyError;
    return Response.json(
      {
        error: esPey
          ? error.message
          : "No se pudo generar el QR CoDi con pey.",
        codigo: esPey ? error.tipo : "PEY_ERROR",
      },
      { status: esPey && error.status === 503 ? 503 : 502 }
    );
  }
}
