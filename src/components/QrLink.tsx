"use client";

import { useEffect, useState } from "react";

interface Props {
  valor: string;
  tamano?: number;
  className?: string;
}

export default function QrLink({ valor, tamano = 180, className = "" }: Props) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let activo = true;

    import("qrcode")
      .then((QR) =>
        QR.toDataURL(valor, {
          width: tamano * 2,
          margin: 1,
          color: { dark: "#1c1917", light: "#ffffff" },
        })
      )
      .then((url) => {
        if (activo) setDataUrl(url);
      })
      .catch(() => {
        if (activo) setError(true);
      });

    return () => {
      activo = false;
    };
  }, [valor, tamano]);

  if (error) {
    return (
      <div className="rounded-xl bg-stone-100 p-3 text-xs text-stone-500">
        No se pudo generar el QR.
      </div>
    );
  }

  if (!dataUrl) {
    return (
      <div
        className={`aspect-square w-full max-w-full animate-pulse rounded-xl bg-stone-200 ${className}`}
        style={{ maxWidth: tamano }}
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={dataUrl}
      alt={`Código QR con la dirección ${valor}`}
      width={tamano}
      height={tamano}
      className={`h-auto w-full max-w-full rounded-xl ${className}`}
    />
  );
}
