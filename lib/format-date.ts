const dateFormat = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "UTC",
});

// DD/MM/AAAA, en UTC para que servidor y navegador muestren el mismo día.
export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}
