import Link from "next/link";
import { PUESTO_DEMO } from "@/lib/config";
import Image from "next/image";
import heroImg from "@/app/assets/images/hero.webp";
import logoImg from "@/app/assets/images/logo-mark.webp";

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
    accion: "Canta",
    titulo: "La bocina canta",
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
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-6 sm:px-6">
        <Link
          href="/"
          aria-label="TocaYa, inicio"
          className="flex items-center"
        >
          <Image
            src={logoImg}
            alt="TocaYa"
            className="h-9 w-auto object-contain"
          />
        </Link>
        <nav className="flex items-center gap-5 text-sm font-semibold">
          <Link
            href={`/pagar/${PUESTO_DEMO.id}`}
            className="hidden text-stone-500 transition hover:text-tinta sm:block"
          >
            Ver demo cliente
          </Link>
          <Link
            href="/puesto"
            className="rounded-full bg-tinta px-5 py-2.5 text-background transition hover:bg-chile"
          >
            Abrir puesto
          </Link>
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-24 px-5 pb-24 sm:px-6">
        <section className="grid items-center gap-14 py-6 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:gap-16">
          <div className="animar-entrada flex flex-col items-start gap-7">
            <span className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.24em] text-chile">
              <span className="flex gap-1.5">
                <span className="h-2 w-2 rounded-full bg-chile" />
                <span className="h-2 w-2 rounded-full bg-maiz" />
                <span className="h-2 w-2 rounded-full bg-verde" />
                <span className="h-2 w-2 rounded-full bg-cielo" />
              </span>
              Prototipo del Hackatón México 2026
            </span>
            <h1 className="font-display text-5xl font-semibold leading-[1.02] tracking-[-0.03em] sm:text-6xl lg:text-[4.4rem]">
              Tu negocio <span className="italic text-chile">cobra</span>.
              <br />
              Tu nomas <span className="italic text-verde">dilo</span>.
            </h1>
            <p className="max-w-md text-lg leading-relaxed text-stone-600">
              Sin terminales. Sin comisiones. Solo tu voz y un cobro que llega.
            </p>
            <div className="flex flex-wrap items-center gap-x-7 gap-y-4">
              <Link
                href="/puesto"
                className="rounded-full bg-chile px-7 py-3.5 text-sm font-semibold text-white shadow-[0_14px_30px_-18px_rgba(250,2,2,0.85)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_34px_-18px_rgba(250,2,2,0.85)]"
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

          <figure className="animar-entrada mx-auto w-full max-w-2xl [animation-delay:120ms]">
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
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="etiqueta">El ritual</span>
              <span className="h-px w-10 bg-chile" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-400">
                3 movimientos · 0 tecleo
              </span>
            </div>
            <div className="flex flex-wrap items-end justify-between gap-5">
              <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Del dicho al cobro,{" "}
                <span className="italic text-chile">sin teclear</span>.
              </h2>
            </div>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {PASOS.map((paso) => (
              <article
                key={paso.numero}
                className={`tarjeta-artesanal group flex flex-col gap-5 border-t-4 p-7 transition duration-300 hover:-translate-y-1 hover:shadow-[0_32px_60px_-40px_rgba(36,25,19,0.65)] ${paso.borde}`}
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
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-8">
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="etiqueta">Sin rodeos</span>
              <span className="h-px w-10 bg-verde" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-stone-400">
                4 razones · 0 enredos
              </span>
            </div>
            <div className="flex flex-wrap items-end justify-between gap-5">
              <h2 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
                Hecho para el <span className="italic text-verde">mercado</span>{" "}
                mexicano.
              </h2>
            </div>
          </div>
          <div className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
            {BENEFICIOS.map((beneficio) => (
              <article
                key={beneficio.titulo}
                className="group flex gap-4 border-t border-tinta/15 pt-5 transition-colors hover:border-chile/60"
              >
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
            ))}
          </div>
        </section>

        <section className="relative overflow-hidden rounded-[2rem] bg-verde px-8 py-10 text-crema sm:px-12 sm:py-14">
          <div
            aria-hidden
            className="absolute -right-16 -top-20 h-72 w-72 rounded-full bg-maiz/20 blur-3xl"
          />
          <div
            aria-hidden
            className="absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-chile/20 blur-3xl"
          />
          <div aria-hidden className="absolute inset-x-0 top-0 flex h-1">
            <span className="flex-1 bg-chile" />
            <span className="flex-1 bg-maiz" />
            <span className="flex-1 bg-crema" />
            <span className="flex-1 bg-cielo" />
          </div>

          <div className="relative grid gap-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-center">
            <div className="flex flex-col items-start gap-5">
              <span className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.24em] text-maiz">
                <span className="h-px w-8 bg-maiz/70" />
                Modo contingencia
              </span>
              <h2 className="max-w-xl font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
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
                className="mt-1 rounded-full bg-maiz px-5 py-2.5 text-sm font-semibold text-tinta transition hover:-translate-y-0.5 hover:bg-crema"
              >
                Verlo en el puesto →
              </Link>
            </div>

            <div className="flex flex-col gap-2 rounded-2xl border border-crema/20 bg-crema/10 p-5 backdrop-blur-sm">
              {CONTINGENCIA.map((paso) => (
                <div
                  key={paso.numero}
                  className="flex items-center gap-3 rounded-xl bg-tinta/15 px-4 py-3"
                >
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${paso.color}`} />
                  <span className="font-mono text-[10px] text-maiz">
                    {paso.numero}
                  </span>
                  <span className="text-sm font-semibold text-crema">
                    {paso.texto}
                  </span>
                </div>
              ))}
            </div>
          </div>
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
