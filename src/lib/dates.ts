/** Today's date in Baghdad as YYYY-MM-DD (en-CA formats that way). */
export const todayBaghdad = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Baghdad" }).format(new Date());

/** "30/11/2026" for display. */
export const formatDate = (iso: string | null | undefined) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "—");

/** Arabic count agreement: 3–10 take the plural ("5 أقساط"), others the singular ("12 قسط", "1 قسط"). */
export const count = (n: number, singular: string, plural: string) => `${n} ${n >= 3 && n <= 10 ? plural : singular}`;

/** "2026-11" → "تشرين الثاني 2026" (Iraqi month names, Western digits). */
export const formatPeriod = (period: string) =>
  new Intl.DateTimeFormat("ar-IQ", { month: "long", year: "numeric", numberingSystem: "latn", timeZone: "UTC" }).format(new Date(period + "-01T00:00:00Z"));
