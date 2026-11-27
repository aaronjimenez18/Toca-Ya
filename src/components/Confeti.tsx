import type { CSSProperties } from "react";

const COLORES = ["#fa0202", "#ffb300", "#088b4d", "#0e8fa3", "#241913"];

/** Papelitos de colores que caen cuando se confirma un cobro. */
export default function Confeti() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      {Array.from({ length: 18 }, (_, indice) => (
        <span
          key={indice}
          className="confeti"
          style={
            {
              "--x": `${(indice * 37 + 11) % 96}%`,
              "--retraso": `${(indice % 6) * 90}ms`,
              "--dur": `${1900 + (indice % 4) * 260}ms`,
              "--deriva": `${((indice % 5) - 2) * 26}px`,
              "--giro": `${(indice % 2 ? 1 : -1) * (360 + indice * 17)}deg`,
              background: COLORES[indice % COLORES.length],
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
