import Link from "next/link";
import type { CSSProperties } from "react";
import { PUESTO_DEMO } from "@/lib/config";
import Image from "next/image";
import Revelar from "@/components/Revelar";
import heroImg from "@/app/assets/images/hero.webp";
import logoImg from "@/app/assets/images/logo-mark.webp";

/** Retraso en ms para escalonar la entrada de varias piezas. */
const retraso = (ms: number) => ({ "--retraso": `${ms}ms` }) as CSSProperties;

const PASOS = [
  {
    numero: "01",
    accion: "Habla",
    titulo: "El taquero habla",
    texto:
      "Manos ocupadas, cero tecleo. Dice “cobra ciento cuarenta y cinco pesos” y el monto aparece al instante.",
    borde: "border-chile",
    acento: "text-chile",
  },
  {
    numero: "02",
    accion: "Toca",
    titulo: "El cliente toca",
    texto:
      "Acerca su celular al sticker NFC o escanea el QR. Sin descargar apps: se abre el cobro CoDi del puesto.",
    borde: "border-maiz",
    acento: "text-maiz",
  },
  {
    numero: "03",
    accion: "Anuncia",
    titulo: "La bocina confirma",
    texto:
      "Cuando llega el webhook de pago, el puesto anuncia en voz alta: “¡Pagado! 145 pesos recibidos”. Cero fraudes.",
    borde: "border-verde",
    acento: "text-verde",
  },
];

const CONTINGENCIA = [
  { numero: "01", texto: "Sin señal", color: "bg-chile" },
  { numero: "02", texto: "Cobro guardado", color: "bg-maiz" },
  { numero: "03", texto: "Bitácora lista", color: "bg-crema" },
];

const BENEFICIOS = [
  {
    titulo: "Sin comisiones de terminal",
    texto: "El puesto se queda con lo que vende.",
    color: "bg-chile",
    contraste: "text-white",
  },
  {
    titulo: "Sin acceso a la banca del dueño",
    texto:
      "El empleado nunca ve saldos ni la app del banco. Solo ve el monto y la confirmación del cobro.",
    color: "bg-maiz",
    contraste: "text-tinta",
  },
  {
    titulo: "Trazabilidad real",
    texto:
      "Cada cobro queda registrado con monto, hora y transacción de Banxico. Nada de comprobantes falsos.",
    color: "bg-verde",
    contraste: "text-white",
  },
  {
    titulo: "Modo contingencia",
    texto:
      "Si se cae el internet del mercado, los cobros en efectivo se guardan en local y se genera la bitácora que exige la ley.",
    color: "bg-cielo",
    contraste: "text-white",
  },
];

export default function Home() {
  return (
    <div className="flex min-h-full flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-3 px-5 py-5 sm:px-6 sm:py-6">
        <Link
          href="/"
          aria-label="TocaYa, inicio"
          className="animar-entrada flex items-center"
        >
          <Image
            src={logoImg}
            alt="TocaYa"
            className="h-9 w-auto object-contain"
          />
        </Link>
        <nav
          className="animar-entrada flex shrink-0 items-center gap-4 text-xs font-semibold sm:gap-5 sm:text-sm"
          style={retraso(90)}
        >
          <Link
            href={`/pagar/${PUESTO_DEMO.id}`}
            className="hidden text-stone-500 transition hover:text-tinta sm:block"
          >
            Ver demo cliente
          </Link>
          <Link
            href="/puesto"
            className="whitespace-nowrap rounded-full bg-tinta px-4 py-2.5 text-background transition hover:bg-chile sm:px-5"
          >
            Abrir puesto
          </Link>
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-16 px-5 pb-16 sm:gap-20 sm:px-6 sm:pb-24 lg:gap-24">
        <section className="grid items-center gap-10 py-4 sm:gap-14 sm:py-6 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:gap-16">
          <div className="flex flex-col items-start gap-7">
            <span
              className="animar-entrada flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.24em] text-chile"
              style={retraso(140)}
            >
              <span className="flex gap-1.5">
                <span
                  className="animar-titilar h-2 w-2 rounded-full bg-chile"
                  style={retraso(0)}
                />
                <span
                  className="animar-titilar h-2 w-2 rounded-full bg-maiz"
                  style={retraso(180)}
                />
                <span
                  className="animar-titilar h-2 w-2 rounded-full bg-verde"
                  style={retraso(360)}
                />
                <span
                  className="animar-titilar h-2 w-2 rounded-full bg-cielo"
                  style={retraso(540)}
                />
              </span>
              Prototipo del Hackatón México 2026
            </span>
            <h1
              className="animar-entrada font-display text-[clamp(2.5rem,9vw,4.4rem)] font-semibold leading-[1.05] tracking-[-0.03em]"
              style={retraso(220)}
            >
              Tu negocio <span className="italic text-chile">cobra</span>.
              <br />
              Tu nomas <span className="italic text-verde">dilo</span>.
            </h1>
            <p
              className="animar-entrada max-w-md text-base leading-relaxed text-stone-600 sm:text-lg"
              style={retraso(320)}
            >
              Sin terminales. Sin comisiones. Solo tu voz y un cobro que llega.
            </p>
            <div
              className="animar-entrada flex w-full flex-wrap items-center gap-x-7 gap-y-3 sm:gap-y-4"
              style={retraso(420)}
            >
              <Link
                href="/puesto"
                className="boton-brillo rounded-full bg-chile px-6 py-3.5 text-sm font-semibold text-white shadow-[0_14px_30px_-18px_rgba(250,2,2,0.85)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_34px_-18px_rgba(250,2,2,0.85)] sm:px-7"
              >
                Abrir el puesto <span aria-hidden>→</span>
              </Link>
              <Link
                href={`/pagar/${PUESTO_DEMO.id}`}
                className="group inline-flex items-center gap-2 text-sm font-semibold text-tinta underline decoration-maiz decoration-2 underline-offset-8 transition hover:decoration-chile"
              >
                Probar como cliente
                <span
                  aria-hidden
                  className="transition group-hover:translate-x-1"
                >
                  →
                </span>
              </Link>
            </div>
          </div>

          <figure
            className="animar-entrada mx-auto w-full max-w-2xl"
            style={retraso(280)}
          >
            <Image
              src={heroImg}
              alt="Imagen principal de TocaYa: cobro por voz con CoDi y API de pey"
              preload
              placeholder="blur"
              sizes="(max-width: 1024px) 90vw, 52vw"
              className="hero-imagen h-auto w-full object-contain"
            />
          </figure>
        </section>

        <section className="flex flex-col gap-8">
          <Revelar className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="etiqueta">El ritual</span>
              <span className="h-px w-10 bg-chile" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-400">
                3 movimientos · 0 tecleo
              </span>
            </div>
            <div className="flex flex-wrap items-end justify-between gap-5">
              <h2 className="font-display text-[clamp(1.75rem,6vw,2.25rem)] font-semibold tracking-tight">
                Del dicho al cobro,{" "}
                <span className="italic text-chile">sin teclear</span>.
              </h2>
            </div>
          </Revelar>
          <div className="grid gap-5 md:grid-cols-3">
            {PASOS.map((paso, indice) => (
              <Revelar key={paso.numero} retraso={indice * 140} className="h-full">
                <article
                  className={`tarjeta-artesanal group flex h-full flex-col gap-5 border-t-4 p-5 transition duration-300 hover:-translate-y-1 hover:shadow-[0_32px_60px_-40px_rgba(36,25,19,0.65)] sm:p-7 ${paso.borde}`}
                >
                <div className="flex items-start justify-between gap-3">
                  <span
                    className={`font-display text-4xl font-semibold leading-none ${paso.acento}`}
                  >
                    {paso.numero}
                  </span>
                  <span
                    className={`text-[10px] font-bold uppercase tracking-[0.2em] ${paso.acento}`}
                  >
                    {paso.accion}
                  </span>
                </div>
                <h3 className="font-display text-2xl font-semibold leading-tight">
                  {paso.titulo}
                </h3>
                <p className="text-sm leading-relaxed text-stone-600">
                  {paso.texto}
                </p>
                  <div className="mt-auto flex items-center justify-between border-t border-tinta/10 pt-4">
                    <span className="text-[10px] uppercase tracking-[0.18em] text-stone-400">
                      Paso {paso.numero}
                    </span>
                    <span
                      aria-hidden
                      className={`font-display text-xl transition group-hover:translate-x-1 ${paso.acento}`}
                    >
                      →
                    </span>
                  </div>
                </article>
              </Revelar>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-8">
          <Revelar className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="etiqueta">Sin rodeos</span>
              <span className="h-px w-10 bg-verde" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-400">
                4 razones · 0 enredos
              </span>
            </div>
            <div className="flex flex-wrap items-end justify-between gap-5">
              <h2 className="font-display text-[clamp(1.75rem,6vw,2.25rem)] font-semibold tracking-tight">
                Hecho para el <span className="italic text-verde">mercado</span>{" "}
                mexicano.
              </h2>
            </div>
          </Revelar>
          <div className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
            {BENEFICIOS.map((beneficio, indice) => (
              <Revelar
                key={beneficio.titulo}
                retraso={indice * 110}
              >
                <article className="group flex gap-4 border-t border-tinta/15 pt-5 transition-colors hover:border-chile/60">
                <span
                  className={`mt-1 grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-bold ${beneficio.color} ${beneficio.contraste}`}
                >
                  ✓
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold">
                    {beneficio.titulo}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600">
                    {beneficio.texto}
                  </p>
                </div>
                </article>
              </Revelar>
            ))}
          </div>
        </section>

        <section className="relative overflow-hidden rounded-[1.5rem] bg-verde px-6 py-8 text-crema sm:rounded-[2rem] sm:px-12 sm:py-14">
          <div
            aria-hidden
            className="animar-blob absolute -right-16 -top-20 h-72 w-72 rounded-full bg-maiz/20 blur-3xl"
          />
          <div
            aria-hidden
            className="animar-blob absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-chile/20 blur-3xl"
            style={retraso(-4500)}
          />
          <div aria-hidden className="absolute inset-x-0 top-0 flex h-1">
            <span className="animar-linea flex-1 bg-chile" />
            <span
              className="animar-linea flex-1 bg-maiz"
              style={retraso(180)}
            />
            <span
              className="animar-linea flex-1 bg-crema"
              style={retraso(360)}
            />
            <span
              className="animar-linea flex-1 bg-cielo"
              style={retraso(540)}
            />
          </div>

          <Revelar className="relative grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-center">
            <div className="flex flex-col items-start gap-5">
              <span className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.24em] text-maiz">
                <span className="h-px w-8 bg-maiz/70" />
                Modo contingencia
              </span>
              <h2 className="max-w-xl font-display text-[clamp(1.75rem,6vw,2.25rem)] font-semibold leading-tight tracking-tight">
                Se cayó el internet del mercado. El puesto sigue{" "}
                <span className="italic text-maiz">cobrando</span>.
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-crema/85">
                Los cobros en efectivo se guardan en el dispositivo y, al volver
                la conexión, se sincronizan y se genera automáticamente la
                bitácora de falla. Sin perder trazabilidad.
              </p>
              <Link
                href="/puesto"
                className="boton-brillo mt-1 rounded-full bg-maiz px-5 py-2.5 text-sm font-semibold text-tinta transition hover:-translate-y-0.5 hover:bg-crema"
              >
                Verlo en el puesto →
              </Link>
            </div>

            <div className="flex flex-col gap-2 rounded-2xl border border-crema/20 bg-crema/10 p-4 backdrop-blur-sm sm:p-5">
              {CONTINGENCIA.map((paso, indice) => (
                <div
                  key={paso.numero}
                  className="flex items-center gap-3 rounded-xl bg-tinta/15 px-4 py-3"
                >
                  <span
                    className={`animar-titilar h-2.5 w-2.5 shrink-0 rounded-full ${paso.color}`}
                    style={retraso(indice * 220)}
                  />
                  <span className="font-mono text-[10px] text-maiz">
                    {paso.numero}
                  </span>
                  <span className="text-sm font-semibold text-crema">
                    {paso.texto}
                  </span>
                </div>
              ))}
            </div>
          </Revelar>
        </section>
      </main>

      <footer className="mt-auto border-t border-tinta/10">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-5 py-8 text-[11px] text-stone-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="font-semibold">
            TocaYa · Hackatón México 2026 · Desarrollado por{" "}
            <a
              href="https://aaronjimenez.netlify.app/"
              className="text-chile hover:underline"
            >
              Aaron Jiménez
            </a>
          </p>
          <p>
            Prototipo demostrativo. Las marcas CoDi y pey pertenecen a sus
            titulares.
          </p>
        </div>
      </footer>
    </div>
  );
}
