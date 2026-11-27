-- TocaYa · esquema de Supabase
-- Pega este archivo completo en el SQL Editor de tu proyecto y ejecútalo.
-- El servidor usa la service_role key, por eso las tablas quedan con RLS
-- activado y sin políticas públicas: nadie desde el navegador puede leerlas.

create extension if not exists pgcrypto;

create table if not exists public.cobros (
  id uuid primary key,
  puesto_id text not null,
  monto numeric(12, 2) not null check (monto > 0),
  concepto text not null,
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'pagado', 'cancelado')),
  creado_en timestamptz not null default now(),
  pagado_en timestamptz,
  transaction_id text,
  metodo text not null default 'codi',
  qr_url text,
  qr_string text,
  pey_qr_id text unique,
  pey_push_id text,
  num_ref text unique,
  monto_recibido numeric(12, 2)
);

create index if not exists cobros_puesto_creado_idx
  on public.cobros (puesto_id, creado_en desc);

create index if not exists cobros_estado_idx
  on public.cobros (estado);

create table if not exists public.webhook_eventos (
  webhook_id text primary key,
  tipo text not null,
  recibido_en timestamptz not null default now(),
  payload jsonb not null
);

create table if not exists public.contingencias (
  id uuid primary key,
  puesto_id text not null,
  inicio timestamptz not null default now(),
  fin timestamptz,
  motivo text not null,
  cobros integer not null default 0,
  total numeric(12, 2) not null default 0
);

create index if not exists contingencias_puesto_inicio_idx
  on public.contingencias (puesto_id, inicio desc);

alter table public.cobros enable row level security;
alter table public.webhook_eventos enable row level security;
alter table public.contingencias enable row level security;

-- Sin políticas: solo la service_role key (servidor) puede acceder.
-- Si más adelante quieres leer desde el navegador con la anon key,
-- agrega políticas explícitas para las columnas que necesites.
