/** "2027-01-15" → 2027. Lecture directe du texte : pas de décalage de fuseau au 1er janvier. */
export const yearOf = (date?: string | null): number | null => {
  const y = Number(date?.slice(0, 4));
  return y || null;
};

/** "2027-01-15" → 0 (janvier). */
export const monthIndexOf = (date?: string | null): number | null => {
  const m = Number(date?.slice(5, 7));
  return m ? m - 1 : null;
};

/** Années à proposer : celles des données + l'année en cours et la suivante, de la plus récente à la plus ancienne. */
export const yearOptions = (dates: (string | null | undefined)[]): number[] => {
  const current = new Date().getFullYear();
  const set = new Set<number>([current, current + 1]);
  dates.forEach((d) => {
    const y = yearOf(d);
    if (y) set.add(y);
  });
  return Array.from(set).sort((a, b) => b - a);
};
