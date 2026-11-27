"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type ReconocimientoVoz = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((evento: ResultadoVoz) => void) | null;
  onerror: ((evento: ErrorVoz) => void) | null;
  onend: (() => void) | null;
};

type ResultadoVoz = {
  results?: ArrayLike<ArrayLike<{ transcript?: string }>>;
};

type ErrorVoz = {
  error?: string;
};

type ConstructorReconocimiento = new () => ReconocimientoVoz;

function obtenerConstructor(): ConstructorReconocimiento | null {
  if (typeof window === "undefined") return null;
  const ventana = window as unknown as {
    SpeechRecognition?: ConstructorReconocimiento;
    webkitSpeechRecognition?: ConstructorReconocimiento;
  };
  return ventana.SpeechRecognition ?? ventana.webkitSpeechRecognition ?? null;
}

const MENSAJES_ERROR: Record<string, string> = {
  "not-allowed":
    "Permiso de micrófono denegado. Actívalo en el navegador o usa el modo manual.",
  "service-not-allowed": "El navegador no permitió el servicio de voz.",
  "no-speech": "No escuché nada. Intenta de nuevo.",
  "audio-capture": "No se encontró un micrófono.",
  network: "Falló la red del servicio de voz.",
  aborted: "Escucha cancelada.",
};

export function useReconocimientoVoz(alEscuchar: (texto: string) => void) {
  const [escuchando, setEscuchando] = useState(false);
  const [soportado, setSoportado] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const reconocimientoRef = useRef<ReconocimientoVoz | null>(null);
  const callbackRef = useRef(alEscuchar);
  callbackRef.current = alEscuchar;

  useEffect(() => {
    const Constructor = obtenerConstructor();
    if (!Constructor) {
      setSoportado(false);
      return;
    }

    const reconocimiento = new Constructor();
    reconocimiento.lang = "es-MX";
    reconocimiento.continuous = false;
    reconocimiento.interimResults = false;
    reconocimiento.maxAlternatives = 1;

    reconocimiento.onresult = (evento) => {
      const texto = evento.results?.[0]?.[0]?.transcript;
      if (typeof texto === "string" && texto.trim().length > 0) {
        callbackRef.current(texto);
      }
    };

    reconocimiento.onerror = (evento) => {
      const codigo = evento.error ?? "desconocido";
      setError(MENSAJES_ERROR[codigo] ?? "No se pudo usar el micrófono.");
    };

    reconocimiento.onend = () => setEscuchando(false);

    reconocimientoRef.current = reconocimiento;

    return () => {
      try {
        reconocimiento.abort();
      } catch {
        // sin acción
      }
      reconocimientoRef.current = null;
    };
  }, []);

  const escuchar = useCallback(() => {
    setError(null);
    const reconocimiento = reconocimientoRef.current;
    if (!reconocimiento) {
      setSoportado(false);
      return;
    }
    try {
      reconocimiento.start();
      setEscuchando(true);
    } catch {
      // start() lanza si ya estaba escuchando; lo detenemos y dejamos que el
      // usuario vuelva a intentarlo.
      try {
        reconocimiento.stop();
      } catch {
        // sin acción
      }
    }
  }, []);

  const detener = useCallback(() => {
    try {
      reconocimientoRef.current?.stop();
    } catch {
      // sin acción
    }
  }, []);

  return { escuchando, soportado, error, escuchar, detener };
}

export function useVozSintetica() {
  const [soportado, setSoportado] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      setSoportado(false);
      return;
    }
    // Dispara la carga de voces en algunos navegadores.
    window.speechSynthesis.getVoices();
  }, []);

  const hablar = useCallback((texto: string) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

    window.speechSynthesis.cancel();
    const locucion = new SpeechSynthesisUtterance(texto);
    locucion.lang = "es-MX";
    locucion.rate = 1;
    locucion.pitch = 1;

    const voces = window.speechSynthesis.getVoices();
    const vozEspanol = voces.find((voz) =>
      voz.lang.toLowerCase().startsWith("es")
    );
    if (vozEspanol) locucion.voice = vozEspanol;

    window.speechSynthesis.speak(locucion);
  }, []);

  return { hablar, soportado };
}
