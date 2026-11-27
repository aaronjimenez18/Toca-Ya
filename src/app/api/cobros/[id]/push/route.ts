import type { NextRequest } from "next/server";
import { actualizarPushCobro, obtenerCobro } from "@/lib/almacen";
import { crearPushCodi, PeyError, peyConfigurado } from "@/lib/pey";

interface Contexto {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, contexto: Contexto) {
  const { id } = await contexto.params;

  let cuerpo: unknown;
  try {
    cuerpo = await request.json();
  } catch {
    return Response.json(
      { error: "El cuerpo de la petición debe ser JSON." },
      { status: 400 }
    );
  }

  const telefonoCrudo = (cuerpo as { telefono?: unknown }).telefono;
  const telefono =
    typeof telefonoCrudo === "string"
      ? telefonoCrudo.replace(/\D/g, "")
      : "";

  if (!/^\d{10}$/.test(telefono)) {
    return Response.json(
      { error: "Escribe un teléfono mexicano de 10 dígitos." },
      { status: 400 }
    );
  }

  if (!peyConfigurado()) {
    return Response.json(
      { error: "La integración con pey no está configurada." },
      { status: 503 }
    );
  }

  try {
    const cobro = await obtenerCobro(id);

    if (!cobro) {
      return Response.json({ error: "Cobro no encontrado." }, { status: 404 });
    }

    if (cobro.estado !== "pendiente") {
      return Response.json(
        { error: "Este cobro ya no está pendiente." },
        { status: 409 }
      );
    }

    if (!cobro.num_ref) {
      return Response.json(
        { error: "El cobro no tiene una referencia numérica." },
        { status: 500 }
      );
    }

    const push = await crearPushCodi({
      amount: cobro.monto,
      phoneNumber: telefono,
      concept: cobro.concepto,
      expiration: 360,
      numRef: cobro.num_ref,
      metadata: { cobroId: cobro.id },
    });

    await actualizarPushCobro(cobro.id, push.transactionId);

    return Response.json({
      ok: true,
      transactionId: push.transactionId,
      codiId: push.codiId,
    });
  } catch (error) {
    console.error("[tocaya] Error al enviar la notificación push:", error);

    const esPey = error instanceof PeyError;
    return Response.json(
      {
        error: esPey
          ? error.message
          : "No se pudo enviar la solicitud CoDi al teléfono.",
        codigo: esPey ? error.tipo : "PEY_ERROR",
      },
      { status: esPey && error.status === 503 ? 503 : 502 }
    );
  }
}
