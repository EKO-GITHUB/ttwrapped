/**
 * Chrome's `Intl` has no Hausa: in its second language, English, a Hausa sentence would have "Monday" in it. These are the
 * words other browsers use.
 */
const NAMES: Record<string, string> = {
  January: "Janairu",
  February: "Faburairu",
  March: "Maris",
  April: "Afirilu",
  June: "Yuni",
  July: "Yuli",
  August: "Agusta",
  September: "Satumba",
  October: "Oktoba",
  November: "Nuwamba",
  December: "Disamba",
  Feb: "Fab",
  Apr: "Afi",
  Jun: "Yun",
  Jul: "Yul",
  Aug: "Agu",
  Sept: "Sat",
  Oct: "Okt",
  Nov: "Nuw",
  Dec: "Dis",
  Sunday: "Lahadi",
  Monday: "Litinin",
  Tuesday: "Talata",
  Wednesday: "Laraba",
  Thursday: "Alhamis",
  Friday: "Jummaʼa",
  Saturday: "Asabar",
  Sun: "Lah",
  Mon: "Lit",
  Tue: "Tal",
  Wed: "Lar",
  Thu: "Alh",
  Fri: "Jum",
  Sat: "Asa",
};

const PAST: Partial<Record<Intl.RelativeTimeFormatUnit, { one: string; many: string; now?: string }>> = {
  second: { one: "dakika 1 da ta gabata", many: "dakiku", now: "yanzu" },
  minute: { one: "minti 1 da ya gabata", many: "mintuna" },
  hour: { one: "awa 1 da ta gabata", many: "awanni" },
  day: { one: "jiya", many: "kwanaki", now: "yau" },
  week: { one: "satin da ya gabata", many: "makonni" },
  month: { one: "watan da ya gabata", many: "watanni" },
  year: { one: "bara", many: "shekaru" },
};

export type Date_Format = {
  format: (date: Date | number) => string;
  formatRange: (start: Date | number, end: Date | number) => string;
  formatToParts: (date?: Date | number) => Intl.DateTimeFormatPart[];
};

export function create_date_format(locales: string[], options: Intl.DateTimeFormatOptions): Date_Format {
  if (!lacks_hausa(locales)) return new Intl.DateTimeFormat(locales, options);

  const english = new Intl.DateTimeFormat(locales.slice(1), options);
  const has_long_month = options.month === "long" || options.dateStyle === "long" || options.dateStyle === "full";
  const translate = (text: string) =>
    text.replace(/[A-Z][a-z]+/g, (word) => (word === "May" && has_long_month ? "Mayu" : (NAMES[word] ?? word)));
  return {
    format: (date) => translate(english.format(date)),
    formatRange: (start, end) => translate(english.formatRange(start, end)),
    formatToParts: (date) => english.formatToParts(date).map(({ type, value }) => ({ type, value: translate(value) })),
  };
}

export function format_relative_time(locales: string[], value: number, unit: Intl.RelativeTimeFormatUnit) {
  const words = value <= 0 && lacks_hausa(locales) ? PAST[unit] : undefined;
  if (words && value === -1) return words.one;
  if (words && value < -1) return `${words.many} ${-value} da suka gabata`;
  return words?.now ?? new Intl.RelativeTimeFormat(locales, { numeric: "auto" }).format(value, unit);
}

function lacks_hausa(locales: string[]) {
  return locales[0] === "ha" && Intl.DateTimeFormat.supportedLocalesOf("ha").length === 0;
}
