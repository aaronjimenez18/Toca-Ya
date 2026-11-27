import { Suspense } from "react";
import PagarCliente from "@/components/PagarCliente";

export default function PagarPage({
  params,
}: {
  params: Promise<{ puestoId: string }>;
}) {
  return (
    <Suspense fallback={<CargandoPago />}>
      <ContenidoPago params={params} />
    </Suspense>
  );
}

async function ContenidoPago({
  params,
}: {
  params: Promise<{ puestoId: string }>;
}) {
  const { puestoId } = await params;
  return <PagarCliente puestoId={puestoId} />;
}

function CargandoPago() {
  return (
    <div className="fondo-puntos flex min-h-full flex-col">
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
        <section className="rounded-3xl border-2 border-tinta bg-white p-8 text-center shadow-[6px_6px_0_0_#1c1917]">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-stone-200 border-t-chile" />
          <p className="mt-4 text-sm font-bold text-stone-500">
            Cargando puesto…
          </p>
        </section>
      </main>
    </div>
  );
}
