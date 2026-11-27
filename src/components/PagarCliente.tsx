"use client";

import Link from "next/link";
import Image from "next/image";
import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import { buscarPuesto } from "@/lib/config";
import Confeti from "@/components/Confeti";
import logoImg from "@/app/assets/images/logo-mark.webp";
import { formatearMonto } from "@/lib/dinero";
import { useCobros } from "@/hooks/useCobros";

export default function PagarCliente({ puestoId }: { puestoId: string }) {
  const puesto = buscarPuesto(puestoId);
  const [errorAccion, setErrorAccion] = useState<string | null>(null);
  const {
    cobros,
    modo,
    error: errorDatos,
    cancelar,
    pagarDemo,
  } = useCobros(puestoId);
  const cargando = modo === "cargando";

  const ultimo = cobros[0] ?? null;
  const pendiente = ultimo?.estado === "pendiente" ? ultimo : null;
  const pagado = ultimo?.estado === "pagado" ? ultimo : null;
  const [celebrando, setCelebrando] = useState(false);
  const pagoVistoRef = useRef(pagado?.id ?? null);

  useEffect(() => {
    if (!pagado || pagoVistoRef.current === pagado.id) return;
    pagoVistoRef.current = pagado.id;
    setCelebrando(true);
    const temporizador = setTimeout(() => setCelebrando(false), 2200);
    return () => clearTimeout(temporizador);
  }, [pagado]);

  if (!puesto) {
    return (
      <Marco>
        <section className="tarjeta-artesanal border-t-4 border-chile p-6 text-center sm:p-8">
          <span className="font-display text-4xl font-semibold text-chile">
            ?
          </span>
          <h1 className="mt-3 font-display text-2xl font-semibold">
            Puesto no encontrado
          </h1>
          <p className="mt-2 text-sm text-stone-500">
            Revisa el QR o pide al vendedor el enlace correcto.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-full bg-maiz px-5 py-2.5 text-sm font-semibold text-tinta transition hover:-translate-y-0.5"
          >
            Volver al inicio
          </Link>
        </section>
      </Marco>
    );
  }

  return (
    <Marco>
      <header className="mb-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div>
            <p className="font-display text-sm font-semibold leading-tight">
              {puesto.nombre}
            </p>
            <p className="text-[10px] font-semibold text-stone-400">
              {puesto.giro}
            </p>
          </div>
        </div>
      </header>

      {cargando && (
        <section className="tarjeta-artesanal p-6 text-center sm:p-8">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-stone-200 border-t-chile" />
          <p className="mt-4 text-sm text-stone-500">
            Conectando con el puesto…
          </p>
        </section>
      )}

      {!cargando && !ultimo && (
        <section className="tarjeta-artesanal border-t-4 border-maiz p-6 text-center sm:p-8">
          <span className="font-display text-4xl font-semibold text-maiz">
            …
          </span>
          <h1 className="mt-3 font-display text-2xl font-semibold">
            Esperando tu cobro
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-stone-500">
            El vendedor todavía no genera el cobro. Esta pantalla se actualizará
            sola en cuanto lo haga.
          </p>
          <div className="mt-6 flex items-center justify-center gap-1.5">
            <span className="animar-titilar h-2 w-2 rounded-full bg-chile" />
            <span
              className="animar-titilar h-2 w-2 rounded-full bg-maiz"
              style={{ "--retraso": "180ms" } as CSSProperties}
            />
            <span
              className="animar-titilar h-2 w-2 rounded-full bg-verde"
              style={{ "--retraso": "360ms" } as CSSProperties}
            />
          </div>
        </section>
      )}

      {pendiente && (
        <section className="tarjeta-artesanal border-t-4 border-chile p-6 text-center sm:p-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-stone-400">
            Total a pagar
          </p>
          <p className="mt-2 font-display text-[clamp(2.25rem,9vw,3.75rem)] font-semibold leading-tight tabular-nums tracking-tight">
            {formatearMonto(pendiente.monto)}
          </p>
          <p className="mt-2 font-display text-sm italic text-stone-500">
            {pendiente.concepto}
          </p>

          <button
            type="button"
            onClick={() => {
              setErrorAccion(null);
              void pagarDemo(pendiente.id).catch((e: unknown) =>
                setErrorAccion(
                  e instanceof Error ? e.message : "No se pudo pagar."
                )
              );
            }}
            className="boton-brillo mt-7 w-full rounded-full bg-chile px-5 py-4 text-lg font-semibold text-white shadow-[0_16px_32px_-18px_rgba(250,2,2,0.9)] transition hover:-translate-y-0.5"
          >
            Pagar {formatearMonto(pendiente.monto)}
          </button>

          <button
            type="button"
            onClick={() => {
              setErrorAccion(null);
              const audio = new Audio("/sonidos/pago-cancelado.mp3");
              void audio.play().catch(() => {});
              void cancelar(pendiente.id).catch((e: unknown) =>
                setErrorAccion(
                  e instanceof Error ? e.message : "No se pudo cancelar."
                )
              );
            }}
            className="mt-3 w-full rounded-full border border-tinta/20 px-5 py-3 text-sm font-semibold text-stone-500 transition hover:border-chile hover:text-chile"
          >
            Cancelar cobro
          </button>

          {(errorAccion || errorDatos) && (
            <p className="mt-3 rounded-2xl bg-chile/10 px-4 py-2 text-center text-xs font-semibold text-chile">
              {errorAccion ?? errorDatos}
            </p>
          )}
        </section>
      )}

      {pagado && (
        <section className="tarjeta-artesanal relative overflow-hidden border-t-4 border-verde p-6 text-center sm:p-8">
          <div
            aria-hidden
            className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-maiz/25 blur-2xl"
          />
          <div
            aria-hidden
            className="absolute -bottom-12 -left-10 h-32 w-32 rounded-full bg-chile/10 blur-2xl"
          />
          <div className="relative flex flex-col items-center">
            <span className="animar-sello grid h-16 w-16 place-items-center rounded-full bg-verde font-display text-3xl font-semibold text-white shadow-[0_18px_36px_-16px_rgba(8,139,77,0.9)] sm:h-20 sm:w-20 sm:text-4xl">
              ✓
            </span>
            <span
              className="animar-entrada etiqueta mt-6 text-verde"
              style={{ "--retraso": "140ms" } as CSSProperties}
            >
              Pago confirmado
            </span>
            <h1
              className="animar-entrada mt-2 font-display text-3xl font-semibold text-tinta"
              style={{ "--retraso": "220ms" } as CSSProperties}
            >
              ¡Pagado!
            </h1>
            <p
              className="animar-entrada mt-1 font-display text-[clamp(2.25rem,9vw,3.75rem)] font-semibold leading-tight tabular-nums tracking-tight text-chile"
              style={{ "--retraso": "300ms" } as CSSProperties}
            >
              {formatearMonto(pagado.monto)}
            </p>
            <p className="mt-4 max-w-xs font-display text-sm italic text-stone-600">
              La bocina del puesto ya anunció tu pago.
            </p>
            {pagado.transaction_id && (
              <div className="mt-6 w-full rounded-2xl bg-crema/45 px-4 py-3">
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-stone-500">
                  Transacción
                </p>
                <p className="mt-1 break-all font-mono text-[11px] text-tinta">
                  {pagado.transaction_id}
                </p>
              </div>
            )}
            <div className="mt-6 flex w-full gap-1">
              <span className="h-0.5 flex-1 bg-chile" />
              <span className="h-0.5 flex-1 bg-maiz" />
              <span className="h-0.5 flex-1 bg-verde" />
              <span className="h-0.5 flex-1 bg-cielo" />
            </div>
          </div>
        </section>
      )}

      {!cargando && ultimo?.estado === "cancelado" && (
        <section className="tarjeta-artesanal border-t-4 border-stone-300 p-6 text-center sm:p-8">
          <span className="animar-sacudida inline-block font-display text-4xl font-semibold text-stone-400">
            ×
          </span>
          <h1 className="mt-3 font-display text-2xl font-semibold">
            Cobro cancelado
          </h1>
          <p className="mt-2 text-sm text-stone-500">
            El vendedor canceló el cobro. Pídele que genere uno nuevo.
          </p>
        </section>
      )}

      {celebrando && <Confeti />}

      <footer className="mt-6 text-center text-[10px] font-semibold text-stone-400">
        TocaYa · Hackatón México 2026 · CoDi + API de pey
      </footer>
    </Marco>
  );
}

function Marco({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-col">
      <div className="mx-auto flex w-full max-w-md items-center justify-between gap-3 px-5 py-5 sm:py-6">
        <Link
          href="/"
          aria-label="Volver al inicio"
          className="group flex items-center gap-2"
        >
          <span
            aria-hidden
            className="font-display text-lg text-chile transition group-hover:-translate-x-1"
          >
            ←
          </span>
          <Image
            src={logoImg}
            alt="TocaYa"
            className="h-8 w-auto object-contain"
          />
        </Link>
        <span className="etiqueta">Cobro CoDi</span>
      </div>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-start px-5 pb-10 pt-2 sm:justify-center sm:pb-12 sm:pt-0">
        {children}
      </main>
    </div>
  );
}
