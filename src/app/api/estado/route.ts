import { connection } from "next/server";
import { almacenConfigurado } from "@/lib/almacen";
import { peyConfigurado } from "@/lib/pey";

/**
 * `connection()` obliga a que esta ruta se ejecute en cada request: sin eso,
 * Cache Components podría prerenderizarla en el build y congelar el estado
 * de las variables de entorno.
 */
export async function GET() {
  await connection();

  const pey = peyConfigurado();
  const supabase = almacenConfigurado();

  return Response.json({
    pey,
    almacen: supabase ? "supabase" : "memoria",
    demo: !pey,
    compartido: supabase && !pey,
  });
}
