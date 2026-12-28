/**
 * Année affichée sur le site (titres, plafonds), à l'heure suisse.
 * Elle passe à l'année suivante dès le 28 décembre, pour que Google et les
 * visiteurs voient déjà la nouvelle année.
 */
const DAYS_AHEAD = 4;

export function siteYear(now: Date = new Date()): number {
  return Number(
    new Intl.DateTimeFormat("en", { timeZone: "Europe/Zurich", year: "numeric" }).format(
      now.getTime() + DAYS_AHEAD * 86_400_000,
    ),
  );
}
