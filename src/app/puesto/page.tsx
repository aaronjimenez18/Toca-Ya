"use client";

import Link from "next/link";
import Image from "next/image";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import Confeti from "@/components/Confeti";
import QrLink from "@/components/QrLink";
import { PUESTO_DEMO } from "@/lib/config";
import logoImg from "@/app/assets/images/logo-mark.webp";
import { formatearMonto, interpretarMonto, montoParaVoz } from "@/lib/dinero";
import { useCobros } from "@/hooks/useCobros";
import { useReconocimientoVoz, useVozSintetica } from "@/hooks/useSpeech";
import type { Cobro } from "@/lib/types";

/** Archivos en public/sonidos/, servidos desde /sonidos/. */
const SONIDO_PAGADO = "/sonidos/pagado.mp3";
const SONIDO_CANCELADO = "/sonidos/pago-cancelado.mp3";

type Filtro = "aceptados" | "pendientes" | "cancelados";

const FILTROS: Array<{
  id: Filtro;
  etiqueta: string;
  estado: Cobro["estado"];
  punto: string;
}> = [
  { id: "aceptados", etiqueta: "Aceptados", estado: "pagado", punto: "bg-verde" },
  {
    id: "pendientes",
    etiqueta: "Pendientes",
    estado: "pendiente",
    punto: "bg-maiz",
  },
  {
    id: "cancelados",
    etiqueta: "Cancelados",
    estado: "cancelado",
    punto: "bg-stone-300",
  },
];

const ESTILO_ESTADO: Record<Cobro["estado"], string> = {
  pagado: "bg-verde text-white",
  pendiente: "bg-maiz text-tinta",
  cancelado: "bg-stone-200 text-stone-500",
};

const BARRA_ESTADO: Record<Cobro["estado"], string> = {
  pagado: "bg-verde",
  pendiente: "bg-maiz",
  cancelado: "bg-stone-300",
};

const ICONO_ESTADO: Record<Cobro["estado"], string> = {
  pagado: "bg-verde/10 text-verde",
  pendiente: "bg-maiz/25 text-tinta",
  cancelado: "bg-stone-100 text-stone-400",
};

const MONTO_ESTADO: Record<Cobro["estado"], string> = {
  pagado: "text-verde",
  pendiente: "text-tinta",
  cancelado: "text-stone-400",
};

const ETIQUETA_ESTADO: Record<Cobro["estado"], string> = {
  pagado: "Pagado",
  pendiente: "Pendiente",
  cancelado: "Cancelado",
};

export default function PuestoPage() {
  const puesto = PUESTO_DEMO;

  const [monto, setMonto] = useState(0);
  const [aviso, setAviso] = useState<string | null>(null);
  const [modoManual, setModoManual] = useState(false);
  const [valorManual, setValorManual] = useState("");
  const [origen, setOrigen] = useState("");
  const [filtro, setFiltro] = useState<Filtro>("aceptados");
  const [celebrando, setCelebrando] = useState(false);

  const {
    cobros,
    modo,
    error: errorDatos,
    crear: crearCobro,
    cancelar,
    pagarDemo,
  } = useCobros(puesto.id);
  const { hablar } = useVozSintetica();
  const inicializadoRef = useRef(false);
  const pagadosVistosRef = useRef<Set<string>>(new Set());
  const audioPagadoRef = useRef<HTMLAudioElement | null>(null);
  const audioCanceladoRef = useRef<HTMLAudioElement | null>(null);
  const temporizadorConfetiRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  useEffect(() => {
    const pagado = new Audio(SONIDO_PAGADO);
    pagado.preload = "auto";
    pagado.volume = 0.9;
    audioPagadoRef.current = pagado;

    const cancelado = new Audio(SONIDO_CANCELADO);
    cancelado.preload = "auto";
    cancelado.volume = 0.9;
    audioCanceladoRef.current = cancelado;

    return () => {
      pagado.pause();
      cancelado.pause();
      audioPagadoRef.current = null;
      audioCanceladoRef.current = null;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (temporizadorConfetiRef.current) {
        clearTimeout(temporizadorConfetiRef.current);
      }
    };
  }, []);

  const anunciarPagado = useCallback(
    (monto: number) => {
      const mensaje = `¡Pagado! ${montoParaVoz(monto)} recibidos`;
      const audio = audioPagadoRef.current;

      setCelebrando(true);
      if (temporizadorConfetiRef.current) {
        clearTimeout(temporizadorConfetiRef.current);
      }
      temporizadorConfetiRef.current = setTimeout(() => {
        setCelebrando(false);
      }, 2200);

      if (!audio) {
        hablar(mensaje);
        return;
      }

      // Si el archivo no carga o el navegador bloquea el audio, igual se anuncia.
      let anunciado = false;
      const hablarDespuesDelSonido = () => {
        if (anunciado) return;
        anunciado = true;
        hablar(mensaje);
      };

      audio.onended = hablarDespuesDelSonido;
      audio.onerror = hablarDespuesDelSonido;
      audio.currentTime = 0;
      void audio.play().catch(hablarDespuesDelSonido);
    },
    [hablar],
  );

  const reproducirCancelado = useCallback(() => {
    const audio = audioCanceladoRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    void audio.play().catch(() => {
      // El navegador puede bloquear el audio; no interrumpimos el cobro.
    });
  }, []);

  useEffect(() => {
    if (modo === "cargando") return;

    if (!inicializadoRef.current) {
      // Primera carga: registra los pagos existentes sin anunciarlos.
      inicializadoRef.current = true;
      pagadosVistosRef.current = new Set(
        cobros
          .filter((cobro) => cobro.estado === "pagado")
          .map((cobro) => cobro.id),
      );
      return;
    }

    const recienPagados = cobros.filter(
      (cobro) =>
        cobro.estado === "pagado" && !pagadosVistosRef.current.has(cobro.id),
    );
    if (recienPagados.length > 0) {
      for (const cobro of recienPagados) {
        pagadosVistosRef.current.add(cobro.id);
      }
      anunciarPagado(recienPagados[0].monto);
    }
  }, [cobros, modo, anunciarPagado]);

  useEffect(() => {
    setOrigen(window.location.origin);
  }, []);

  const activo = cobros.find((cobro) => cobro.estado === "pendiente") ?? null;
  const totalPagado = cobros
    .filter((cobro) => cobro.estado === "pagado")
    .reduce((total, cobro) => total + cobro.monto, 0);

  const conteos: Record<Filtro, number> = {
    aceptados: cobros.filter((cobro) => cobro.estado === "pagado").length,
    pendientes: cobros.filter((cobro) => cobro.estado === "pendiente").length,
    cancelados: cobros.filter((cobro) => cobro.estado === "cancelado").length,
  };

  const filtroActivo =
    FILTROS.find((opcion) => opcion.id === filtro) ?? FILTROS[0];
  const visibles = cobros
    .filter((cobro) => cobro.estado === filtroActivo.estado)
    .slice(0, 8);

  const crear = useCallback(
    async (valor: number) => {
      if (!(valor > 0)) return;
      try {
        await crearCobro(valor);
        hablar(`Cobro de ${montoParaVoz(valor)}. Cliente escanea el QR.`);
        // Dejamos visible el monto mientras el cobro está activo.
        setAviso(null);
        setModoManual(false);
        setValorManual("");
      } catch (e) {
        setAviso(e instanceof Error ? e.message : "No se pudo crear el cobro.");
      }
    },
    [crearCobro, hablar],
  );

  const alEscuchar = useCallback(
    (texto: string) => {
      const interpretado = interpretarMonto(texto);

      if (!interpretado) {
        setAviso("No entendí el monto. Intenta otra vez o usa el modo manual.");
        return;
      }

      setAviso(null);
      setMonto(interpretado.monto);

      if (interpretado.esComando) {
        void crear(interpretado.monto);
      }
    },
    [crear],
  );

  const { escuchando, soportado, error: errorVoz, escuchar } =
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
    <div className="flex min-h-full flex-col">
      <header className="mx-auto flex w-full max-w-xl items-center justify-between gap-3 px-5 py-5 sm:py-6">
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
        <span className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-verde/25 bg-verde/10 px-3 py-1 text-[10px] font-bold text-verde sm:text-[11px]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-verde" />
          Puesto en línea
        </span>
      </header>

      <main className="mx-auto flex w-full max-w-xl flex-col gap-6 px-5 pb-16">
        {/* Tarjeta principal */}
        <section className="tarjeta-artesanal border-t-4 border-chile p-5 sm:p-8">
          <div className="flex flex-col gap-1">
            <span className="etiqueta">Modo puesto</span>
            <h1 className="font-display text-2xl font-semibold leading-tight">
              {puesto.nombre}
            </h1>
            <p className="text-xs font-semibold text-stone-400">{puesto.giro}</p>
          </div>

          <p className="mt-8 text-center text-[11px] font-bold uppercase tracking-[0.2em] text-stone-400">
            Monto a cobrar
          </p>
          <p
            key={monto}
            className="animar-monto mt-1 text-center font-display text-[clamp(2.25rem,10vw,4.5rem)] font-semibold leading-tight tabular-nums tracking-tight"
          >
            {formatearMonto(monto)}
          </p>

          {/* Voz */}
          <div className="mt-7 flex flex-col items-center gap-4">
            <button
              type="button"
              onClick={escuchar}
              disabled={!soportado}
              className={`relative grid h-20 w-20 place-items-center rounded-full text-white shadow-[0_18px_35px_-18px_rgba(250,2,2,0.9)] transition hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-40 sm:h-24 sm:w-24 ${
                escuchando ? "animar-onda bg-chile" : "bg-chile"
              }`}
              aria-label="Escuchar el monto por voz"
            >
              <MicIcono className="h-9 w-9 sm:h-10 sm:w-10" />
            </button>
            {escuchando && (
              <div aria-hidden className="flex h-6 items-center gap-1">
                {[0, 1, 2, 3, 4].map((indice) => (
                  <span
                    key={indice}
                    className="barra-sonido h-5 w-1 rounded-full bg-chile"
                    style={
                      { "--retraso": `${indice * 90}ms` } as CSSProperties
                    }
                  />
                ))}
              </div>
            )}
            <p className="text-center text-sm text-stone-600">
              {escuchando
                ? "Escuchando… di “cobra ciento cuarenta y cinco pesos”"
                : soportado
                  ? "Toca y dicta el monto"
                  : "Tu navegador no soporta voz. Usa el modo manual."}
            </p>

            {(errorVoz || errorDatos || aviso) && (
              <p className="rounded-2xl bg-chile/10 px-4 py-2 text-center text-xs font-semibold text-chile">
                {errorVoz ?? errorDatos ?? aviso}
              </p>
            )}

            <button
              type="button"
              onClick={() => setModoManual((valor) => !valor)}
              className="text-xs font-semibold text-stone-500 underline decoration-maiz decoration-2 underline-offset-4 transition hover:text-tinta"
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
                  className="w-full rounded-2xl border border-tinta/20 bg-card px-4 py-3 font-display text-lg font-semibold tabular-nums outline-none focus:border-chile focus:ring-2 focus:ring-maiz/40"
                />
                <button
                  type="button"
                  onClick={usarManual}
                  className="rounded-full bg-maiz px-5 py-3 text-sm font-semibold text-tinta transition hover:-translate-y-0.5"
                >
                  Usar
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => void crear(monto)}
            disabled={monto <= 0}
            className="boton-brillo mt-7 w-full rounded-full bg-chile px-5 py-4 text-lg font-semibold text-white shadow-[0_16px_32px_-18px_rgba(250,2,2,0.9)] transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-400 disabled:shadow-none"
          >
            Cobrar {monto > 0 ? formatearMonto(monto) : ""} con CoDi
          </button>
          <p className="mt-3 text-center text-[11px] text-stone-400">
            El cliente escanea el QR o toca el sticker NFC del puesto.
          </p>
        </section>

        {/* Cobro activo */}
        {activo && (
          <section className="tarjeta-artesanal animar-pago animar-barrido border-t-4 border-maiz p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-full bg-maiz/25 px-2 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-tinta sm:px-3 sm:text-[11px]">
                Esperando pago
              </span>
              <span className="whitespace-nowrap font-display text-xl font-semibold tabular-nums sm:text-2xl">
                {formatearMonto(activo.monto)}
              </span>
            </div>

            <div className="mt-5 flex flex-col items-center gap-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex w-full flex-col items-center gap-2 sm:w-auto">
                {origen ? (
                  <QrLink valor={`${origen}/pagar/${puesto.id}`} tamano={150} />
                ) : (
                  <div className="aspect-square w-[150px] max-w-full animate-pulse rounded-2xl bg-crema/40" />
                )}
                <p className="max-w-[220px] break-all text-center text-[10px] font-mono text-stone-400 sm:max-w-[180px]">
                  {origen}/pagar/{puesto.id}
                </p>
              </div>

              <div className="flex w-full flex-col gap-2 sm:max-w-[190px]">
                <p className="text-center text-xs leading-relaxed text-stone-600 sm:text-left">
                  Muestra este QR al cliente o deja que toque el sticker NFC.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    void pagarDemo(activo.id).catch((e: unknown) =>
                      setAviso(
                        e instanceof Error ? e.message : "No se pudo pagar."
                      )
                    );
                  }}
                  className="rounded-full bg-verde px-4 py-2.5 text-sm font-semibold text-white shadow-[0_12px_26px_-16px_rgba(8,139,77,0.9)] transition hover:-translate-y-0.5"
                >
                  Simular pago (demo)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    void cancelar(activo.id).catch((e: unknown) =>
                      setAviso(
                        e instanceof Error ? e.message : "No se pudo cancelar."
                      )
                    );
                    reproducirCancelado();
                    setMonto(0);
                  }}
                  className="rounded-full border border-tinta/20 px-4 py-2.5 text-sm font-semibold text-stone-500 transition hover:border-chile hover:text-chile"
                >
                  Cancelar cobro
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Cobros con pestañas */}
        <section className="tarjeta-artesanal p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-chile" />
              <h2 className="etiqueta">Cobros de hoy</h2>
            </div>
            <span className="rounded-full bg-crema/40 px-3 py-1 text-[11px] font-bold text-tinta">
              {cobros.length} en total
            </span>
          </div>

          <div className="mt-4 flex items-center justify-between rounded-2xl bg-verde/5 px-4 py-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-stone-500">
              Cobrado hoy
            </span>
            <span className="font-display text-xl font-semibold tabular-nums text-chile">
              {formatearMonto(totalPagado)}
            </span>
          </div>

          <div className="sin-scrollbar mt-5 flex gap-2 overflow-x-auto pb-2">
            {FILTROS.map((opcion) => {
              const activa = opcion.id === filtro;
              return (
                <button
                  key={opcion.id}
                  type="button"
                  onClick={() => setFiltro(opcion.id)}
                  className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                    activa
                      ? "border-tinta bg-tinta text-crema"
                      : "border-tinta/10 bg-crema/30 text-stone-500 hover:border-chile/40 hover:text-tinta"
                  }`}
                >
                  <span className={`h-2 w-2 rounded-full ${opcion.punto}`} />
                  {opcion.etiqueta}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      activa
                        ? "bg-crema/20 text-crema"
                        : "bg-card/80 text-stone-500"
                    }`}
                  >
                    {conteos[opcion.id]}
                  </span>
                </button>
              );
            })}
          </div>

          {visibles.length === 0 ? (
            <p className="mt-3 rounded-2xl border border-dashed border-maiz/60 bg-maiz/10 px-4 py-6 text-center text-sm text-stone-600">
              No hay cobros en {filtroActivo.etiqueta.toLowerCase()}.
            </p>
          ) : (
            <ul className="mt-3 flex flex-col gap-2">
              {visibles.map((cobro) => (
                <FilaCobro key={cobro.id} cobro={cobro} />
              ))}
            </ul>
          )}
        </section>

        <p className="text-center text-[11px] font-semibold text-stone-400">
          {modo === "compartido"
            ? "Cobros sincronizados entre dispositivos"
            : modo === "real"
              ? "Cobros CoDi en tiempo real"
              : modo === "cargando"
                ? "Conectando con el puesto…"
                : "Demo local · comparte el QR para probar"}
        </p>
        {celebrando && <Confeti />}
      </main>
    </div>
  );
}

function FilaCobro({ cobro }: { cobro: Cobro }) {
  return (
    <li className="group relative flex items-center justify-between gap-2 overflow-hidden rounded-2xl border border-tinta/10 bg-card/60 py-3 pl-4 pr-2 transition hover:border-chile/40 hover:bg-card sm:gap-3 sm:pl-5 sm:pr-3">
      <span
        className={`absolute inset-y-0 left-0 w-1 ${BARRA_ESTADO[cobro.estado]}`}
      />
      <div className="flex items-center gap-3">
        <span
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-full font-display text-base font-semibold ${ICONO_ESTADO[cobro.estado]}`}
        >
          {cobro.estado === "pagado"
            ? "✓"
            : cobro.estado === "pendiente"
              ? "…"
              : "×"}
        </span>
        <div className="min-w-0">
          <p
            className={`whitespace-nowrap font-display text-base font-semibold tabular-nums sm:text-lg ${MONTO_ESTADO[cobro.estado]}`}
          >
            {formatearMonto(cobro.monto)}
          </p>
          <p className="text-[11px] text-stone-400">
            {new Date(cobro.creado_en).toLocaleTimeString("es-MX", {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>
      </div>
      <span
        className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-wider sm:px-3 ${ESTILO_ESTADO[cobro.estado]}`}
      >
        {ETIQUETA_ESTADO[cobro.estado]}
      </span>
    </li>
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
