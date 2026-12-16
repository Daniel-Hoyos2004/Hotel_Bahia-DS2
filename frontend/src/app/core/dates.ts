/** Fecha local en formato AAAA-MM-DD (no usa UTC para evitar desfases de un día). */
export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function todayIso(now: Date = new Date()): string {
  return toIsoDate(now);
}

/** Valida la estadía con las mismas reglas del backend. Devuelve el error o null. */
export function validateStay(checkIn: string, checkOut: string, today: string = todayIso()): string | null {
  if (!checkIn && !checkOut) return null;
  if (!checkIn || !checkOut) return 'Indica la fecha de entrada y la de salida.';
  if (checkIn < today) return 'La fecha de entrada no puede estar en el pasado.';
  if (checkOut <= checkIn) return 'La salida debe ser posterior a la entrada.';
  return null;
}
