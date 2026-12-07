import { FALLBACK_LOCALE } from "./languages";

export type Message_Values = Record<string, string | number>;

type Part =
  | { kind: "text"; text: string }
  | { kind: "value"; name: string }
  | { kind: "count" }
  | { kind: "choice"; name: string; is_plural: boolean; options: Map<string, Part[]> }
  | { kind: "tag"; name: string; parts: Part[] };

export type Message_Context = { locale: string; is_rtl: boolean };

const NO_BREAK_SPACE = "\u00a0";
/** French, German and Russian have a space there, and a line shouldn't begin with "?", "%" or a dash. */
const SPACE_AT_SIGN = / (?=[:;!?%»–—])|(?<=«) /g;
const RIGHT_TO_LEFT = /[\p{Script=Arabic}\p{Script=Hebrew}]/u;
/** Dates and times end with one in many languages ("2026 г.", "5 p.m."). A sentence that ends with them gets no second one. */
const ENDS_WITH_PERIOD = /[^.]\.\u2069?$/;
/** "Dal 7 giugno", but "dall'8 giugno": the Italian words for 8, 11, 80 and so on begin with a vowel. */
const ITALIAN_ARTICLE = /(?<!\p{L})(da|a|de|ne|su|i)l $/iu;
const ITALIAN_VOWEL = /^(?:8\d*|11)(?!\d)/;
/** A Latin word pulls the sign after it to its side when more Latin words or digits follow: "ב-TikTok, 50". Not in "U.S. Data". */
const SIGN_AFTER_LATIN = /(?<=\p{Script=Latin}{2})(?=[,.:;](?:\s|$))/gu;
const RIGHT_TO_LEFT_MARK = "\u200f";
/** Hebrew joins "in", "from" and "the" to a foreign word with a hyphen, and a line may not end there: "ב-TikTok". */
const HEBREW_PREFIX = /(?<=\p{Script=Hebrew}-)(?=\S|$)/gu;
const WORD_JOINER = "\u2060";
/** Also for plurals: 5.02 is shown as 5 and needs the form for 5. */
const NUMBER_STYLE = { maximumFractionDigits: 1 };
const parsed_messages = new Map<string, Part[]>();
const number_formats = new Map<string, Intl.NumberFormat>();
const plural_rules = new Map<string, Intl.PluralRules>();

/**
 * A small part of ICU MessageFormat: `{name}`, `{count, plural, one {# video} other {# videos}}`,
 * `{who, select, me {my} other {your}}` and `<link>text</link>`. "#" is the formatted count; it stays on one line with the
 * word after it.
 */
export function format_message(message: string, values: Message_Values, context: Message_Context): string {
  return format_parts(parse_message(message), values, context, (_, children) => children.join("")).join("");
}

/** The same with tags: `render_tag` gets the name of each tag and what is in it. */
export function format_rich_message<Node>(
  message: string,
  values: Message_Values,
  context: Message_Context,
  render_tag: (name: string, children: (Node | string)[], index: number) => Node,
): (Node | string)[] {
  let index = 0;
  return format_parts<Node>(parse_message(message), values, context, (name, children) =>
    render_tag(name, children, index++),
  );
}

/** The names a message uses, for the tests that compare languages. */
export function list_message_names(message: string): string[] {
  const names = new Set<string>();
  const visit = (parts: Part[]) => {
    for (const part of parts) {
      if (part.kind === "value") names.add(part.name);
      if (part.kind === "tag") names.add(`<${part.name}>`);
      if (part.kind === "tag") visit(part.parts);
      if (part.kind === "choice") names.add(part.name);
      if (part.kind === "choice") part.options.forEach(visit);
    }
  };
  visit(parse_message(message));
  return [...names].sort();
}

/** The options of each plural or select in a message, for the tests that compare languages. */
export function list_message_choices(message: string) {
  const choices: { name: string; is_plural: boolean; options: string[] }[] = [];
  const visit = (parts: Part[]) => {
    for (const part of parts) {
      if (part.kind === "tag") visit(part.parts);
      if (part.kind !== "choice") continue;
      choices.push({ name: part.name, is_plural: part.is_plural, options: [...part.options.keys()] });
      part.options.forEach(visit);
    }
  };
  visit(parse_message(message));
  return choices;
}

function format_parts<Node>(
  parts: Part[],
  values: Message_Values,
  context: Message_Context,
  render_tag: (name: string, children: (Node | string)[]) => Node | string,
  count?: number,
): (Node | string)[] {
  const result: (Node | string)[] = [];
  const add = (piece: Node | string) => {
    const last = result.at(-1);
    if (typeof piece !== "string" || typeof last !== "string") return result.push(piece);
    const start = context.locale === "it" && ITALIAN_VOWEL.test(piece) ? shorten_article(last) : last;
    result[result.length - 1] = start + (ENDS_WITH_PERIOD.test(last) ? piece.replace(/^\.(?!\.)/, "") : piece);
  };

  for (const part of parts) {
    if (part.kind === "text") add(context.is_rtl ? mark_direction(part.text) : part.text);
    else if (part.kind === "count") add(format_number(count ?? 0, context.locale));
    else if (part.kind === "value") add(format_value(part.name, values, context));
    else if (part.kind === "tag")
      add(render_tag(part.name, format_parts(part.parts, values, context, render_tag, count)));
    else {
      const value = get_value(part.name, values);
      const chosen = part.is_plural
        ? choose_plural(part.options, Number(value), context.locale)
        : part.options.get(String(value));
      const next_count = part.is_plural ? Number(value) : count;
      const option = chosen ?? part.options.get("other") ?? [];
      for (const piece of format_parts(option, values, context, render_tag, next_count)) add(piece);
    }
  }
  return result;
}

function mark_direction(text: string) {
  return text.replace(SIGN_AFTER_LATIN, RIGHT_TO_LEFT_MARK).replace(HEBREW_PREFIX, WORD_JOINER);
}

function shorten_article(text: string) {
  return text.replace(ITALIAN_ARTICLE, (_, start: string) => {
    if (start.toLowerCase() === "i") return start === "I" ? "L'" : "l'";
    return `${start}ll'`;
  });
}

function format_value(name: string, values: Message_Values, { locale, is_rtl }: Message_Context) {
  const value = get_value(name, values);
  if (typeof value === "number") return format_number(value, locale);
  // A value that runs the other way than the sentence would pull the words and punctuation around it out of order.
  return value !== "" && (is_rtl || RIGHT_TO_LEFT.test(value)) ? `\u2068${value}\u2069` : value;
}

function get_value(name: string, values: Message_Values) {
  const value = values[name];
  if (value === undefined) throw new Error(`A message needs "${name}"`);
  return value;
}

function choose_plural(options: Map<string, Part[]>, count: number, locale: string) {
  let rules = plural_rules.get(locale);
  if (!rules) plural_rules.set(locale, (rules = new Intl.PluralRules([locale, FALLBACK_LOCALE], NUMBER_STYLE)));
  return options.get(`=${count}`) ?? options.get(rules.select(count));
}

function format_number(value: number, locale: string) {
  let format = number_formats.get(locale);
  if (!format) number_formats.set(locale, (format = new Intl.NumberFormat([locale, FALLBACK_LOCALE], NUMBER_STYLE)));
  return format.format(value);
}

function parse_message(message: string): Part[] {
  const known = parsed_messages.get(message);
  if (known) return known;

  let position = 0;

  const fail = (): never => {
    throw new Error(`A message can't be read at ${position}: ${message}`);
  };
  const read = (pattern: RegExp) => {
    pattern.lastIndex = position;
    const match = pattern.exec(message);
    if (!match) return fail();
    position = pattern.lastIndex;
    return match[1] ?? "";
  };

  const parse_parts = (is_end: () => boolean, is_in_plural: boolean): Part[] => {
    const parts: Part[] = [];
    let text = "";
    const end_text = () => {
      if (text) parts.push({ kind: "text", text: text.replace(SPACE_AT_SIGN, NO_BREAK_SPACE) });
      text = "";
    };
    while (!is_end()) {
      if (position >= message.length) fail();
      const character = message[position]!;
      if (character === "{") {
        end_text();
        position += 1;
        parts.push(parse_braces(is_in_plural));
      } else if (character === "<") {
        end_text();
        const name = read(/<([a-z_]+)>/y);
        const end = `</${name}>`;
        parts.push({ kind: "tag", name, parts: parse_parts(() => message.startsWith(end, position), is_in_plural) });
        position += end.length;
      } else if (character === "#" && is_in_plural) {
        end_text();
        parts.push({ kind: "count" });
        position += 1;
        if (message[position] === " ") {
          text = NO_BREAK_SPACE;
          position += 1;
        }
      } else if (character === "}") {
        fail();
      } else {
        text += character;
        position += 1;
      }
    }
    end_text();
    return parts;
  };

  const parse_braces = (is_in_plural: boolean): Part => {
    const name = read(/\s*([a-z_]+)\s*/y);
    if (message[position] === "}") {
      position += 1;
      return { kind: "value", name };
    }
    const is_plural = read(/,\s*(plural|select)\s*,\s*/y) === "plural";
    const options = new Map<string, Part[]>();
    while (message[position] !== "}") {
      const option = read(/(=?[a-z0-9_]+)\s*\{/y);
      options.set(
        option,
        parse_parts(() => message[position] === "}", is_plural || is_in_plural),
      );
      position += 1;
      read(/(\s*)/y);
    }
    position += 1;
    if (!options.has("other")) fail();
    return { kind: "choice", name, is_plural, options };
  };

  const parts = parse_parts(() => position >= message.length, false);
  parsed_messages.set(message, parts);
  return parts;
}
