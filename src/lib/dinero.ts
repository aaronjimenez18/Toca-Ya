const formateador = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
  minimumFractionDigits: 2,
});

export function formatearMonto(monto: number): string {
  return formateador.format(monto);
}

/** Texto pensado para que lo lea la síntesis de voz en español. */
export function montoParaVoz(monto: number): string {
  const entero = Math.floor(monto);
  const centavos = Math.round((monto - entero) * 100);
  if (centavos === 0) return `${entero} pesos`;
  return `${entero} pesos con ${centavos} centavos`;
}

const PALABRAS: Record<string, number> = {
  cero: 0,
  un: 1,
  uno: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  once: 11,
  doce: 12,
  trece: 13,
  catorce: 14,
  quince: 15,
  dieciseis: 16,
  diecisiete: 17,
  dieciocho: 18,
  diecinueve: 19,
  veinte: 20,
  veintiuno: 21,
  veintiun: 21,
  veintiuna: 21,
  veintidos: 22,
  veintitres: 23,
  veinticuatro: 24,
  veinticinco: 25,
  veintiseis: 26,
  veintisiete: 27,
  veintiocho: 28,
  veintinueve: 29,
  treinta: 30,
  cuarenta: 40,
  cincuenta: 50,
  sesenta: 60,
  setenta: 70,
  ochenta: 80,
  noventa: 90,
  cien: 100,
  ciento: 100,
  doscientos: 200,
  doscientas: 200,
  trescientos: 300,
  trescientas: 300,
  cuatrocientos: 400,
  cuatrocientas: 400,
  quinientos: 500,
  quinientas: 500,
  seiscientos: 600,
  seiscientas: 600,
  setecientos: 700,
  setecientas: 700,
  ochocientos: 800,
  ochocientas: 800,
  novecientos: 900,
  novecientas: 900,
};

const RUIDO = new Set([
  "peso",
  "pesos",
  "mxn",
  "cobra",
  "cobrale",
  "cobrales",
  "cobrar",
  "cobramos",
  "cobrando",
  "son",
  "van",
  "serian",
  "por",
  "en",
  "total",
  "efectivo",
  "tarjeta",
  "codi",
  "cliente",
  "senor",
  "senora",
  "joven",
  "amigo",
  "amiga",
  "de",
  "del",
  "la",
  "el",
  "los",
  "las",
  "unos",
  "unas",
]);

export interface MontoInterpretado {
  monto: number;
  esComando: boolean;
}

/**
 * Convierte lo que dijo el taquero en un monto.
 * Ejemplos:
 *  - "Cobra ciento cuarenta y cinco pesos" -> { monto: 145, esComando: true }
 *  - "doscientos cincuenta con cincuenta centavos" -> { monto: 250.5, esComando: false }
 *  - "145.50" -> { monto: 145.5, esComando: false }
 */
export function interpretarMonto(textoOriginal: string): MontoInterpretado | null {
  const texto = normalizar(textoOriginal);
  if (!texto) return null;

  // El reconocimiento de voz a veces se come la "c" de "cobra" ("obra 150"),
  // así que aceptamos cualquier variante que empiece por cobra/obra/cobro.
  const esComando = /\b(?:cobra|obra|cobro)\w*\b/.test(texto);

  // 1) Separa los centavos, si los hay ("con 50 centavos").
  let centavos = 0;
  let textoBase = texto;

  const centavosConDigitos = textoBase.match(/(\d{1,2})\s*centavos?/);
  if (centavosConDigitos) {
    const valor = Number(centavosConDigitos[1]);
    if (valor > 0 && valor < 100) centavos = valor;
    textoBase = textoBase.replace(centavosConDigitos[0], " ");
  } else {
    const indiceCentavos = textoBase.indexOf("centavos");
    if (indiceCentavos !== -1) {
      const antes = textoBase.slice(0, indiceCentavos);
      const indiceCon = antes.lastIndexOf(" con ");
      if (indiceCon !== -1) {
        const valor = parsearPalabras(antes.slice(indiceCon + 5));
        if (valor > 0 && valor < 100) centavos = valor;
        textoBase = antes.slice(0, indiceCon);
      }
    }
  }

  // 2) Si hay dígitos, tienen prioridad ("cobra 145", "145.50", "40,000").
  const conDigitos = textoBase.match(/(\d[\d.,]*)/);
  if (conDigitos) {
    const monto = parsearNumero(conDigitos[1]);
    if (monto !== null && Number.isFinite(monto) && monto > 0) {
      return { monto: redondear(monto + centavos / 100), esComando };
    }
  }

  // 3) Monto dicho con palabras.
  const pesos = parsearPalabras(textoBase);
  if (pesos <= 0 && centavos <= 0) return null;

  return { monto: redondear(pesos + centavos / 100), esComando };
}

function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9.,\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function parsearPalabras(texto: string): number {
  const tokens = texto.split(/[^a-z]+/).filter(Boolean);
  let total = 0;
  let actual = 0;

  for (const token of tokens) {
    if (token === "y" || RUIDO.has(token)) continue;

    if (token === "mil") {
      actual = (actual || 1) * 1000;
      continue;
    }

    if (token === "millon" || token === "millones") {
      total += (actual || 1) * 1_000_000;
      actual = 0;
      continue;
    }

    const valor = PALABRAS[token];
    if (valor !== undefined) {
      actual += valor;
    }
  }

  return total + actual;
}

/** Distingue separador decimal (1-2 dígitos) de separador de millares (3). */
function parsearNumero(tokenOriginal: string): number | null {
  const token = tokenOriginal.replace(/[.,]+$/, "");
  if (!/\d/.test(token)) return null;

  const ultimaComa = token.lastIndexOf(",");
  const ultimoPunto = token.lastIndexOf(".");
  const indiceDecimal = Math.max(ultimaComa, ultimoPunto);

  if (indiceDecimal === -1) return Number(token);

  const decimales = token.slice(indiceDecimal + 1);
  if (decimales.length === 1 || decimales.length === 2) {
    const entero = token.slice(0, indiceDecimal).replace(/[.,]/g, "");
    return Number(`${entero}.${decimales}`);
  }

  // Tres dígitos después del separador: es millar (40,000 / 40.000).
  return Number(token.replace(/[.,]/g, ""));
}

function redondear(monto: number): number {
  return Math.round(monto * 100) / 100;
}
