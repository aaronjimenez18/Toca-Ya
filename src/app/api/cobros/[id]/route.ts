import type { NextRequest } from "next/server";
import { cancelarCobroServidor, obtenerCobro } from "@/lib/almacen";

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

  const accion = (cuerpo as { accion?: unknown }).accion;

  if (accion !== "cancelar") {
    return Response.json(
      { error: "Solo se soporta la acción 'cancelar'." },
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
