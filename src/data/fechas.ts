/** Fecha larga en español («31 de diciembre de 2026»). En UTC: las fechas de las fichas no llevan hora */
export const fechaLarga = (d: Date) =>
  new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(d);

/** Fecha para el atributo datetime (AAAA-MM-DD) */
export const fechaIso = (d: Date) => d.toISOString().slice(0, 10);
