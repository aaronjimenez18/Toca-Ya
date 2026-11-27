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
    <div className="flex min-h-full flex-col">
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-5 py-10">
        <section className="tarjeta-artesanal p-8 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-stone-200 border-t-chile" />
          <p className="mt-4 text-sm text-stone-500">Cargando puesto…</p>
        </section>
      </main>
    </div>
  );
}
