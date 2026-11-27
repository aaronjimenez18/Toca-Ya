"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  cancelarCobro as cancelarCobroLocal,
  crearCobro as crearCobroLocal,
  pagarCobro as pagarCobroLocal,
  suscribirCobros,
} from "@/lib/local-store";
import type { Cobro } from "@/lib/types";

export type ModoDatos = "cargando" | "real" | "local";

interface EstadoServidor {
  pey: boolean;
  almacen: "supabase" | "memoria";
  demo: boolean;
}

interface ErrorApi {
  error?: string;
  codigo?: string;
}

/**
 * Une las dos fuentes de datos del prototipo:
 *
 * - `real`: la API key de pey está configurada. Los cobros viven en el
 *   servidor (Supabase o memoria) y la pantalla hace polling para enterarse
 *   del webhook de pago.
 * - `local`: no hay credenciales. Todo vive en localStorage y se sincroniza
 *   entre pestañas con BroadcastChannel, para poder desarrollar la UI.
 */
export function useCobros(puestoId: string) {
  const [cobros, setCobros] = useState<Cobro[]>([]);
  const [modo, setModo] = useState<ModoDatos>("cargando");
  const [error, setError] = useState<string | null>(null);
  const vivoRef = useRef(true);

  const recargar = useCallback(async () => {
    try {
      const respuesta = await fetch(
        `/api/cobros?puestoId=${encodeURIComponent(puestoId)}`,
        { cache: "no-store" }
      );

      if (!respuesta.ok) {
        throw new Error("No se pudieron cargar los cobros.");
      }

      const datos = (await respuesta.json()) as Cobro[];

      if (vivoRef.current) {
        setCobros(datos);
        setError(null);
      }

      return datos;
    } catch (e) {
      if (vivoRef.current) {
        setError(e instanceof Error ? e.message : "Error de red.");
      }
      return null;
    }
  }, [puestoId]);

  useEffect(() => {
    let activo = true;
    let intervalo: ReturnType<typeof setInterval> | null = null;
    let desuscribir: (() => void) | null = null;

    vivoRef.current = true;

    const usarLocal = () => {
      if (!activo) return;
      setModo("local");
      desuscribir = suscribirCobros(puestoId, (nuevos) => {
        if (!activo) return;
        setCobros(nuevos);
        setError(null);
      });
    };

    async function iniciar() {
      try {
        const respuesta = await fetch("/api/estado", { cache: "no-store" });
        if (!respuesta.ok) throw new Error("Sin estado del servidor.");
        const estado = (await respuesta.json()) as EstadoServidor;
        if (!activo) return;

        if (estado.pey) {
          setModo("real");
          await recargar();
          intervalo = setInterval(() => {
            void recargar();
          }, 2000);
        } else {
          usarLocal();
        }
      } catch {
        usarLocal();
      }
    }

    void iniciar();

    return () => {
      activo = false;
      vivoRef.current = false;
      if (intervalo) clearInterval(intervalo);
      desuscribir?.();
    };
  }, [puestoId, recargar]);

  const crear = useCallback(
    async (monto: number, concepto = "Venta en puesto") => {
      if (modo === "real") {
        const respuesta = await fetch("/api/cobros", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ puestoId, monto, concepto }),
        });

        const datos = (await respuesta.json()) as Cobro & ErrorApi;

        if (!respuesta.ok) {
          throw new Error(datos.error ?? "No se pudo crear el cobro.");
        }

        setCobros((actuales) => [
          datos,
          ...actuales.filter((cobro) => cobro.id !== datos.id),
        ]);

        return datos;
      }

      return crearCobroLocal(puestoId, monto, concepto);
    },
    [modo, puestoId]
  );

  const cancelar = useCallback(
    async (cobroId: string) => {
      if (modo === "real") {
        const respuesta = await fetch(`/api/cobros/${cobroId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ accion: "cancelar" }),
        });

        if (!respuesta.ok) {
          const datos = (await respuesta
            .json()
            .catch(() => null)) as ErrorApi | null;
          throw new Error(datos?.error ?? "No se pudo cancelar el cobro.");
        }

        setCobros((actuales) =>
          actuales.map((cobro) =>
            cobro.id === cobroId
              ? { ...cobro, estado: "cancelado" as const }
              : cobro
          )
        );
        return;
      }

      cancelarCobroLocal(cobroId);
    },
    [modo]
  );

  const pagarDemo = useCallback(
    async (cobroId: string) => {
      if (modo === "real") {
        throw new Error(
          "En modo real el pago se confirma con el webhook de pey."
        );
      }
      pagarCobroLocal(cobroId, `demo-${Date.now()}`);
    },
    [modo]
  );

  const enviarPush = useCallback(
    async (cobroId: string, telefono: string) => {
      const respuesta = await fetch(`/api/cobros/${cobroId}/push`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ telefono }),
      });

      const datos = (await respuesta.json()) as ErrorApi & {
        ok?: boolean;
        transactionId?: string;
      };

      if (!respuesta.ok) {
        throw new Error(
          datos.error ?? "No se pudo enviar la solicitud CoDi."
        );
      }

      return datos;
    },
    []
  );

  return {
    cobros,
    modo,
    error,
    crear,
    cancelar,
    pagarDemo,
    enviarPush,
    recargar,
  };
}
