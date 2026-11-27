# TocaYa

Cobro por voz para mercados mexicanos. La landing está en `/`, el puesto en `/puesto` y la vista del cliente en `/pagar/[puestoId]`.

## Demo local (un solo dispositivo)

Sin credenciales, los cobros viven en `localStorage` y se comparten entre pestañas del mismo navegador:

```bash
npm install
npm run dev
```

Abre `/puesto` en una pestaña y `/pagar/don-chente` en otra.

## Demo sincronizado (producción, entre dispositivos)

Para que el celular del cliente vea el cobro que dicta el puesto en otra laptop, conecta Supabase:

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. En el SQL Editor, pega y ejecuta todo `supabase/schema.sql`.
3. En Vercel → Project → Settings → Environment Variables, agrega:

   | Variable | Valor |
   | --- | --- |
   | `NEXT_PRIVATE_SUPABASE_URL` | Project URL de Supabase |
   | `SUPABASE_SERVICE_ROLE_KEY` | Service role key / `sb_secret_...` (solo servidor; **nunca** la expongas al navegador) |

   La URL también puede llamarse `NEXT_PUBLIC_SUPABASE_URL` o `SUPABASE_URL`; el código acepta las tres. Sin el prefijo `NEXT_PUBLIC_`, Next.js no inyecta el valor en el JavaScript del navegador.

4. Haz redeploy. Verifica en `https://TU-DOMINIO/api/estado` que salga `"almacen":"supabase"` y `"compartido":true`.

Con esas dos variables y sin `PEY_API_KEY`, el demo usa la API compartida: crear, pagar y cancelar se guardan en Supabase y ambas pantallas consultan cada 1.5 segundos. Si además configures `PEY_API_KEY`, los cobros reales se generan con QR CoDi y se confirman con el webhook de pey.

## Next.js boilerplate

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
