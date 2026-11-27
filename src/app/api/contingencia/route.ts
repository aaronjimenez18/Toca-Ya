import type { NextRequest } from "next/server";
import {
  listarContingencias,
  registrarContingencia,
} from "@/lib/almacen";

const PUESTO_ID = /^[a-z0-9-]{1,64}$/;

export async function GET(request: NextRequest) {
  const puestoId = request.nextUrl.searchParams.get("puestoId") ?? "";

  if (!PUESTO_ID.test(puestoId)) {
    return Response.json({ error: "puestoId inválido." }, { status: 400 });
  }

  try {
    return Response.json(await listarContingencias(puestoId));
  } catch (error) {
    console.error("[tocaya] Error al listar contingencias:", error);
    return Response.json(
      { error: "No se pudieron cargar las contingencias." },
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
    motivo?: unknown;
    cobros?: unknown;
    total?: unknown;
  };

  const puestoId = typeof datos.puestoId === "string" ? datos.puestoId : "";
  const motivo =
    typeof datos.motivo === "string" && datos.motivo.trim().length > 0
      ? datos.motivo.trim().slice(0, 200)
      : "Sin conexión";
  const cobros = Number(datos.cobros);
  const total = Number(datos.total);

  if (!PUESTO_ID.test(puestoId)) {
    return Response.json({ error: "puestoId inválido." }, { status: 400 });
  }

  if (!Number.isInteger(cobros) || cobros < 0) {
    return Response.json(
      { error: "El número de cobros debe ser un entero mayor o igual a 0." },
      { status: 400 }
    );
  }

  if (!Number.isFinite(total) || total < 0) {
    return Response.json(
      { error: "El total debe ser un número mayor o igual a 0." },
      { status: 400 }
    );
  }

  try {
    const registro = await registrarContingencia({
      puestoId,
      motivo,
      cobros,
      total,
    });
    return Response.json(registro, { status: 201 });
  } catch (error) {
    console.error("[tocaya] Error al registrar la contingencia:", error);
    return Response.json(
      { error: "No se pudo registrar la contingencia." },
      { status: 500 }
    );
  }
}
