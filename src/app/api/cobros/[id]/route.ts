import type { NextRequest } from "next/server";
import {
  almacenConfigurado,
  cancelarCobroServidor,
  obtenerCobro,
  pagarDemoServidor,
} from "@/lib/almacen";
import { peyConfigurado } from "@/lib/pey";

interface Contexto {
  params: Promise<{ id: string }>;
}

export async function GET(_request: NextRequest, contexto: Contexto) {
  const { id } = await contexto.params;

  try {
    const cobro = await obtenerCobro(id);
    if (!cobro) {
      return Response.json({ error: "Cobro no encontrado." }, { status: 404 });
    }
    return Response.json(cobro);
  } catch (error) {
    console.error("[tocaya] Error al leer el cobro:", error);
    return Response.json(
      { error: "No se pudo leer el cobro." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest, contexto: Contexto) {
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

  const datos = cuerpo as { accion?: unknown; transactionId?: unknown };
  const accion = datos.accion;

  if (accion === "pagar") {
    if (peyConfigurado()) {
      return Response.json(
        { error: "En modo real el pago se confirma con el webhook de pey." },
        { status: 403 }
      );
    }
    if (!almacenConfigurado()) {
      return Response.json(
        { error: "El pago demo necesita Supabase configurado." },
        { status: 503 }
      );
    }

    const transactionId =
      typeof datos.transactionId === "string" &&
      datos.transactionId.trim().length > 0
        ? datos.transactionId.trim().slice(0, 100)
        : `demo-${Date.now()}`;

    try {
      const cobro = await pagarDemoServidor(id, transactionId);
      if (!cobro) {
        return Response.json({ error: "Cobro no encontrado." }, { status: 404 });
      }
      if (cobro.estado !== "pagado") {
        return Response.json(
          { error: "El cobro ya no está pendiente." },
          { status: 409 }
        );
      }
      return Response.json(cobro);
    } catch (error) {
      console.error("[tocaya] Error al pagar el cobro demo:", error);
      return Response.json(
        { error: "No se pudo confirmar el pago." },
        { status: 500 }
      );
    }
  }

  if (accion !== "cancelar") {
    return Response.json(
      { error: "Solo se soportan las acciones 'cancelar' y 'pagar'." },
      { status: 400 }
    );
  }

  try {
    const cobro = await cancelarCobroServidor(id);
    if (!cobro) {
      return Response.json({ error: "Cobro no encontrado." }, { status: 404 });
    }
    return Response.json(cobro);
  } catch (error) {
    console.error("[tocaya] Error al cancelar el cobro:", error);
    return Response.json(
      { error: "No se pudo cancelar el cobro." },
      { status: 500 }
    );
  }
}
