"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import QrLink from "@/components/QrLink";
import { PUESTO_DEMO } from "@/lib/config";
import { formatearMonto, interpretarMonto, montoParaVoz } from "@/lib/dinero";
import {
  cancelarCobro,
  crearCobro,
  pagarCobro,
  suscribirCobros,
} from "@/lib/local-store";
import { useReconocimientoVoz, useVozSintetica } from "@/hooks/useSpeech";
import type { Cobro } from "@/lib/types";

const ESTILO_ESTADO: Record<Cobro["estado"], string> = {
  pagado: "bg-verde/10 text-verde",
  pendiente: "bg-maiz/20 text-amber-700",
  cancelado: "bg-stone-100 text-stone-400",
};

const ETIQUETA_ESTADO: Record<Cobro["estado"], string> = {
  pagado: "Pagado",
  pendiente: "Pendiente",
  cancelado: "Cancelado",
};

export default function PuestoPage() {
  const puesto = PUESTO_DEMO;

  const [cobros, setCobros] = useState<Cobro[]>([]);
  const [monto, setMonto] = useState(0);
  const [textoVoz, setTextoVoz] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  const [modoManual, setModoManual] = useState(false);
  const [valorManual, setValorManual] = useState("");
  const [origen, setOrigen] = useState("");

  const { hablar } = useVozSintetica();
  const inicializadoRef = useRef(false);
  const pagadosVistosRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    return suscribirCobros(puesto.id, (nuevos) => {
      if (!inicializadoRef.current) {
        // Primera carga: registra los pagos existentes sin anunciarlos.
        inicializadoRef.current = true;
        pagadosVistosRef.current = new Set(
          nuevos
            .filter((cobro) => cobro.estado === "pagado")
            .map((cobro) => cobro.id),
        );
      } else {
        const recienPagados = nuevos.filter(
          (cobro) =>
            cobro.estado === "pagado" &&
            !pagadosVistosRef.current.has(cobro.id),
        );
        if (recienPagados.length > 0) {
          for (const cobro of recienPagados) {
            pagadosVistosRef.current.add(cobro.id);
          }
          hablar(`¡Pagado! ${montoParaVoz(recienPagados[0].monto)} recibidos`);
        }
      }

      setCobros(nuevos);
    });
  }, [puesto.id, hablar]);

  useEffect(() => {
    setOrigen(window.location.origin);
  }, []);

  const activo = cobros.find((cobro) => cobro.estado === "pendiente") ?? null;
  const recientes = cobros.slice(0, 6);

  const crear = useCallback(
    (valor: number) => {
      if (!(valor > 0)) return;
      crearCobro(puesto.id, valor);
      hablar(`Cobro de ${montoParaVoz(valor)}. Cliente escanea el QR.`);
      setMonto(0);
      setTextoVoz("");
      setAviso(null);
      setModoManual(false);
      setValorManual("");
    },
    [hablar, puesto.id],
  );

  const alEscuchar = useCallback(
    (texto: string) => {
      setTextoVoz(texto);
      const interpretado = interpretarMonto(texto);

      if (!interpretado) {
        setAviso("No entendí el monto. Intenta otra vez o usa el modo manual.");
        return;
      }

      setAviso(null);
      setMonto(interpretado.monto);

      if (interpretado.esComando) {
        crear(interpretado.monto);
      }
    },
    [crear],
  );

  const { escuchando, soportado, error, escuchar } =
    useReconocimientoVoz(alEscuchar);

  const usarManual = () => {
    const valor = Number(valorManual.replace(",", "."));
    if (Number.isFinite(valor) && valor > 0) {
      setMonto(Math.round(valor * 100) / 100);
      setAviso(null);
      setModoManual(false);
    }
  };

  return (
    <div className="fondo-puntos flex min-h-full flex-col">
      <header className="mx-auto flex w-full max-w-xl items-center justify-between px-4 py-5">
        <Link
          href="/"
          className="text-sm font-bold text-stone-500 transition hover:text-tinta"
        >
          ← TocaYa
        </Link>
        <span className="inline-flex items-center gap-2 rounded-full border border-verde/20 bg-verde/10 px-3 py-1 text-xs font-black text-verde">
          <span className="h-2 w-2 animate-pulse rounded-full bg-verde" />
          Puesto en línea
        </span>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-col gap-5 px-4 pb-16">
        {/* Tarjeta principal */}
        <section className="rounded-3xl border-2 border-tinta bg-white p-6 shadow-[6px_6px_0_0_#1c1917]">
          <div className="flex items-center gap-3">
            <div>
              <h1 className="text-xl font-black leading-tight">
                {puesto.nombre}
              </h1>
              <p className="text-xs font-semibold text-stone-400">
                {puesto.giro}
              </p>
            </div>
          </div>

          <p className="mt-7 text-center text-[11px] font-black uppercase tracking-[0.2em] text-stone-400">
            Monto a cobrar
          </p>
          <p className="mt-1 text-center text-6xl font-black tabular-nums tracking-tight sm:text-7xl">
            {formatearMonto(monto)}
          </p>

          {/* Voz */}
          <div className="mt-6 flex flex-col items-center gap-3">
            <button
              type="button"
              onClick={escuchar}
              disabled={!soportado}
              className={`relative grid h-24 w-24 place-items-center rounded-full border-2 border-tinta text-white shadow-[4px_4px_0_0_#1c1917] transition active:translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 ${
                escuchando
                  ? "animar-onda bg-chile"
                  : "bg-chile hover:bg-rose-600"
              }`}
              aria-label="Escuchar el monto por voz"
            >
              <MicIcono className="h-10 w-10" />
            </button>
            <p className="text-sm font-bold text-stone-500">
              {escuchando
                ? "Escuchando… di “cobra ciento cuarenta y cinco pesos”"
                : soportado
                  ? "Toca y dicta el monto"
                  : "Tu navegador no soporta voz. Usa el modo manual."}
            </p>

            {textoVoz && (
              <p className="rounded-2xl bg-stone-100 px-4 py-2 text-center text-sm font-semibold text-stone-600">
                “{textoVoz}”
              </p>
            )}

            {(error || aviso) && (
              <p className="rounded-2xl bg-chile/10 px-4 py-2 text-center text-xs font-bold text-chile">
                {error ?? aviso}
              </p>
            )}

            <button
              type="button"
              onClick={() => setModoManual((valor) => !valor)}
              className="text-xs font-bold text-stone-400 underline underline-offset-4 transition hover:text-tinta"
            >
              {modoManual ? "Ocultar teclado" : "Escribir monto manualmente"}
            </button>

            {modoManual && (
              <div className="flex w-full max-w-xs items-center gap-2">
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.5"
                  value={valorManual}
                  onChange={(evento) => setValorManual(evento.target.value)}
                  onKeyDown={(evento) => {
                    if (evento.key === "Enter") usarManual();
                  }}
                  placeholder="145.00"
                  className="w-full rounded-2xl border-2 border-tinta bg-white px-4 py-3 text-lg font-black tabular-nums outline-none focus:ring-2 focus:ring-maiz"
                />
                <button
                  type="button"
                  onClick={usarManual}
                  className="rounded-2xl border-2 border-tinta bg-maiz px-4 py-3 text-sm font-black shadow-[3px_3px_0_0_#1c1917] transition hover:-translate-y-0.5"
                >
                  Usar
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => crear(monto)}
            disabled={monto <= 0}
            className="mt-6 w-full rounded-2xl border-2 border-tinta bg-chile px-5 py-4 text-lg font-black text-white shadow-[4px_4px_0_0_#1c1917] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400 disabled:shadow-none"
          >
            Cobrar {monto > 0 ? formatearMonto(monto) : ""} con CoDi
          </button>
          <p className="mt-3 text-center text-[11px] font-semibold text-stone-400">
            El cliente escanea el QR o toca el sticker NFC del puesto.
          </p>
        </section>

        {/* Cobro activo */}
        {activo && (
          <section className="animar-pago rounded-3xl border-2 border-maiz bg-white p-5 shadow-[6px_6px_0_0_#f59e0b]">
            <div className="flex items-center justify-between">
              <span className="rounded-full bg-maiz/20 px-3 py-1 text-[11px] font-black uppercase tracking-widest text-amber-700">
                Esperando pago
              </span>
              <span className="text-2xl font-black tabular-nums">
                {formatearMonto(activo.monto)}
              </span>
            </div>

            <div className="mt-4 flex flex-col items-center gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex flex-col items-center gap-2">
                {origen ? (
                  <QrLink valor={`${origen}/pagar/${puesto.id}`} tamano={150} />
                ) : (
                  <div className="h-[150px] w-[150px] animate-pulse rounded-xl bg-stone-200" />
                )}
                <p className="max-w-[180px] break-all text-center text-[10px] font-semibold text-stone-400">
                  {origen}/pagar/{puesto.id}
                </p>
              </div>

              <div className="flex w-full flex-col gap-2 sm:max-w-[180px]">
                <p className="text-center text-xs font-semibold text-stone-500 sm:text-left">
                  Muestra este QR al cliente o deja que toque el sticker NFC.
                </p>
                <button
                  type="button"
                  onClick={() => pagarCobro(activo.id, `demo-${Date.now()}`)}
                  className="rounded-xl border-2 border-tinta bg-verde px-4 py-2.5 text-sm font-black text-white shadow-[3px_3px_0_0_#1c1917] transition hover:-translate-y-0.5"
                >
                  Simular pago (demo)
                </button>
                <button
                  type="button"
                  onClick={() => cancelarCobro(activo.id)}
                  className="rounded-xl border-2 border-stone-300 bg-white px-4 py-2.5 text-sm font-bold text-stone-500 transition hover:border-tinta hover:text-tinta"
                >
                  Cancelar cobro
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Cobros recientes */}
        <section className="rounded-3xl border-2 border-tinta bg-white p-5 shadow-[4px_4px_0_0_#1c1917]">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-black uppercase tracking-widest text-stone-400">
              Cobros recientes
            </h2>
            <span className="text-xs font-bold text-stone-400">
              {cobros.length} hoy
            </span>
          </div>

          {recientes.length === 0 ? (
            <p className="mt-4 rounded-2xl bg-stone-50 px-4 py-6 text-center text-sm text-stone-400">
              Aún no hay cobros. Dicta un monto para empezar.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-stone-100">
              {recientes.map((cobro) => (
                <li
                  key={cobro.id}
                  className="flex items-center justify-between py-3"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 place-items-center rounded-xl bg-stone-100 text-sm">
                      {cobro.estado === "pagado" ? "✓" : "🧾"}
                    </span>
                    <div>
                      <p className="text-sm font-black tabular-nums">
                        {formatearMonto(cobro.monto)}
                      </p>
                      <p className="text-[11px] font-semibold text-stone-400">
                        {new Date(cobro.creado_en).toLocaleTimeString("es-MX", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-1 text-[10px] font-black uppercase tracking-wider ${ESTILO_ESTADO[cobro.estado]}`}
                  >
                    {ETIQUETA_ESTADO[cobro.estado]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <p className="text-center text-[11px] font-semibold text-stone-400">
          Demo local · Próximo paso: conectar Supabase y el API de pey
        </p>
      </main>
    </div>
  );
}

function MicIcono({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10v1a7 7 0 0 0 14 0v-1" />
      <path d="M12 18v4" />
      <path d="M8 22h8" />
    </svg>
  );
}
