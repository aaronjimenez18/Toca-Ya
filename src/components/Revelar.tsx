"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

interface Props {
  children: React.ReactNode;
  className?: string;
  /** Retraso en ms para escalonar varias piezas de una misma sección. */
  retraso?: number;
}

/**
 * Revela una pieza cuando entra al viewport. El contenido se renderiza visible
 * en el servidor; solo se oculta después de montar si está fuera de pantalla,
 * así que sigue siendo legible si el navegador no ejecuta JavaScript.
 */
export default function Revelar({ children, className = "", retraso = 0 }: Props) {
  const nodo = useRef<HTMLDivElement>(null);
  const [estado, setEstado] = useState<"inicial" | "oculto" | "visto">("inicial");

  useEffect(() => {
    const elemento = nodo.current;
    if (!elemento) return;

    if (typeof IntersectionObserver === "undefined") {
      queueMicrotask(() => setEstado("visto"));
      return;
    }

    if (elemento.getBoundingClientRect().top < window.innerHeight * 0.92) {
      queueMicrotask(() => setEstado("visto"));
      return;
    }

    queueMicrotask(() => setEstado("oculto"));
    const observador = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((entrada) => entrada.isIntersecting)) {
          setEstado("visto");
          observador.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    observador.observe(elemento);

    return () => observador.disconnect();
  }, []);

  return (
    <div
      ref={nodo}
      className={`revelar ${estado === "oculto" ? "revelar-oculto" : ""} ${className}`}
      style={{ "--retraso": `${retraso}ms` } as CSSProperties}
    >
      {children}
    </div>
  );
}
