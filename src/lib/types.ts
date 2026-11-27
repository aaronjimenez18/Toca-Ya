export type EstadoCobro = "pendiente" | "pagado" | "cancelado";

export type MetodoPago = "codi" | "efectivo";

export interface Cobro {
  id: string;
  puesto_id: string;
  monto: number;
  concepto: string;
  estado: EstadoCobro;
  creado_en: string;
  pagado_en: string | null;
  transaction_id: string | null;
  metodo: MetodoPago;
  qr_url: string | null;
  /** Payload EMVCo que se codifica en el QR de CoDi (lo devuelve pey). */
  qr_string: string | null;
  /** IDC del QR asignado por Banxico. Sirve para casar el webhook de pago. */
  pey_qr_id: string | null;
  /** transactionId que devuelve pey al crear una notificación push CoDi. */
  pey_push_id: string | null;
  /** Referencia numérica de 1 a 7 dígitos enviada a Banxico. */
  num_ref: string | null;
  /** Monto que realmente llegó en el webhook (puede diferir del cobrado). */
  monto_recibido: number | null;
}

export interface Puesto {
  id: string;
  nombre: string;
  emoji: string;
  giro: string;
}

export interface RegistroContingencia {
  id: string;
  puesto_id: string;
  inicio: string;
  fin: string | null;
  motivo: string;
  cobros: number;
  total: number;
}
