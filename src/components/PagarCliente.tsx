"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { buscarPuesto } from "@/lib/config";
import { formatearMonto } from "@/lib/dinero";
import { pagarCobro, suscribirCobros } from "@/lib/local-store";
import type { Cobro } from "@/lib/types";

export default function PagarCliente({ puestoId }: { puestoId: string }) {
  const puesto = buscarPuesto(puestoId);
  const [cobros, setCobros] = useState<Cobro[]>([]);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    return suscribirCobros(puestoId, (nuevos) => {
      setCobros(nuevos);
      setCargando(false);
    });
  }, [puestoId]);

  const ultimo = cobros[0] ?? null;
  const pendiente = ultimo?.estado === "pendiente" ? ultimo : null;
  const pagado = ultimo?.estado === "pagado" ? ultimo : null;

  if (!puesto) {
    return (
      <Marco>
        <div className="rounded-3xl border-2 border-tinta bg-white p-8 text-center shadow-[6px_6px_0_0_#1c1917]">
          <p className="text-4xl">🤔</p>
          <h1 className="mt-3 text-xl font-black">Puesto no encontrado</h1>
          <p className="mt-2 text-sm text-stone-500">
            Revisa el QR o pide al vendedor el enlace correcto.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-full border-2 border-tinta bg-maiz px-5 py-2.5 text-sm font-black shadow-[3px_3px_0_0_#1c1917]"
          >
            Volver al inicio
          </Link>
        </div>
      </Marco>
    );
  }

  return (
    <Marco>
      <header className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-xl border-2 border-tinta bg-crema text-lg">
            {puesto.emoji}
          </span>
          <div>
            <p className="text-sm font-black leading-tight">{puesto.nombre}</p>
            <p className="text-[10px] font-semibold text-stone-400">
              {puesto.giro}
            </p>
          </div>
        </div>
        <span className="rounded-full border border-verde/20 bg-verde/10 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-verde">
          CoDi
        </span>
      </header>

      {cargando && (
        <section className="rounded-3xl border-2 border-tinta bg-white p-8 text-center shadow-[6px_6px_0_0_#1c1917]">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-stone-200 border-t-chile" />
          <p className="mt-4 text-sm font-bold text-stone-500">
            Conectando con el puesto…
          </p>
        </section>
      )}

      {!cargando && !ultimo && (
        <section className="rounded-3xl border-2 border-tinta bg-white p-8 text-center shadow-[6px_6px_0_0_#1c1917]">
          <p className="text-4xl">🧾</p>
          <h1 className="mt-3 text-xl font-black">Esperando tu cobro</h1>
          <p className="mt-2 text-sm text-stone-500">
            El vendedor todavía no genera el cobro. Esta pantalla se actualizará
            sola en cuanto lo haga.
          </p>
          <div className="mt-6 flex items-center justify-center gap-1.5">
            <span className="h-2 w-2 animate-bounce rounded-full bg-maiz [animation-delay:-0.3s]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-maiz [animation-delay:-0.15s]" />
            <span className="h-2 w-2 animate-bounce rounded-full bg-maiz" />
          </div>
        </section>
      )}

      {pendiente && (
        <section className="rounded-3xl border-2 border-tinta bg-white p-6 text-center shadow-[6px_6px_0_0_#1c1917]">
          <p className="text-[11px] font-black uppercase tracking-[0.2em] text-stone-400">
            Total a pagar
          </p>
          <p className="mt-2 text-6xl font-black tabular-nums tracking-tight">
            {formatearMonto(pendiente.monto)}
          </p>
          <p className="mt-2 text-sm font-semibold text-stone-500">
            {pendiente.concepto}
          </p>

          <button
            type="button"
            onClick={() => pagarCobro(pendiente.id, `demo-${Date.now()}`)}
            className="mt-7 w-full rounded-2xl border-2 border-tinta bg-chile px-5 py-4 text-lg font-black text-white shadow-[4px_4px_0_0_#1c1917] transition hover:-translate-y-0.5"
          >
            Pagar {formatearMonto(pendiente.monto)}
          </button>

          <p className="mt-4 text-[11px] font-semibold text-stone-400">
            Pago CoDi · Demo del Hackatón México 2026
          </p>
        </section>
      )}

      {pagado && (
        <section className="rounded-3xl border-2 border-verde bg-white p-8 text-center shadow-[6px_6px_0_0_#059669]">
          <span className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-verde text-4xl text-white">
            ✓
          </span>
          <h1 className="mt-5 text-2xl font-black text-verde">¡Pagado!</h1>
          <p className="mt-1 text-4xl font-black tabular-nums">
            {formatearMonto(pagado.monto)}
          </p>
          <p className="mt-3 text-sm font-semibold text-stone-500">
            La bocina del puesto ya anunció tu pago.
          </p>
          {pagado.transaction_id && (
            <p className="mt-4 break-all rounded-xl bg-stone-50 px-3 py-2 text-[10px] font-mono text-stone-400">
              Transacción: {pagado.transaction_id}
            </p>
          )}
        </section>
      )}

      {!cargando && ultimo?.estado === "cancelado" && (
        <section className="rounded-3xl border-2 border-tinta bg-white p-8 text-center shadow-[6px_6px_0_0_#1c1917]">
          <p className="text-4xl">🙈</p>
          <h1 className="mt-3 text-xl font-black">Cobro cancelado</h1>
          <p className="mt-2 text-sm text-stone-500">
            El vendedor canceló el cobro. Pídele que genere uno nuevo.
          </p>
        </section>
      )}

      <footer className="mt-6 text-center text-[10px] font-semibold text-stone-400">
        TocaYa · Hackatón México 2026 · CoDi + API de pey
      </footer>
    </Marco>
  );
}

function Marco({ children }: { children: React.ReactNode }) {
  return (
    <div className="fondo-puntos flex min-h-full flex-col">
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
        {children}
      </main>
    </div>
  );
}
