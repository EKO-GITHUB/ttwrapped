import { z } from "zod";
import { other_names } from "./constants";
import { is_plain_object } from "./json_types";

export type Zod_Def = z.core.$ZodTypes["_zod"]["def"];

/** `lost` holds the paths (`to_path_key`) where something had to be left out or shown as its `.catch()` value. */
export type Read_Result = { is_readable: boolean; data: unknown; lost: Set<string> };

const UNREADABLE = Symbol("unreadable");
const NUMBER_PATTERN = /^-?\d+(\.\d+)?$/;

const name_lookups = new WeakMap<object, Map<string, string>>();

/**
 * Reads what `App_Data_Schema` asks for out of a tidied value (see `tidy_value`), without giving up on all of it when
 * some can't be read: an entry without a field it needs is left out, and a list or map is only unreadable when that
 * happens to most of its entries. A number written as text is read too.
 */
export function read_value(schema: z.core.$ZodType, value: unknown): Read_Result {
  const lost = new Set<string>();
  const data = read_node(schema, value, [], lost);
  const is_readable = data !== UNREADABLE;
  return { is_readable, data: is_readable ? data : build_empty_value(schema), lost };
}

export function to_path_key(path: string[]): string {
  return path.join("\u001f");
}

/**
 * The value without the differences between TikTok's formats that mean nothing:
 * - null for a list or map becomes an empty one, since TikTok's exporter writes null for any with nothing in it.
 *   Nullable schema nodes keep it.
 * - A field that only differs in spelling ("date", "User Name"), or goes by a name TikTok used before (`other_names`),
 *   gets the schema's name.
 */
export function tidy_value(schema: z.core.$ZodType, value: unknown): unknown {
  const def = get_def(schema);
  if (def.type === "optional") return tidy_value(def.innerType, value);
  if (value === null) return def.type === "array" ? [] : def.type === "record" ? {} : value;
  if (def.type === "nullable") return tidy_value(def.innerType, value);

  if (def.type === "array" && Array.isArray(value)) return value.map((item) => tidy_value(def.element, item));
  if (def.type === "record" && is_plain_object(value)) return tidy_fields(value, () => def.valueType);
  if (def.type === "object" && is_plain_object(value)) {
    return tidy_fields(use_known_names(value, def.shape), (key) =>
      Object.hasOwn(def.shape, key) ? def.shape[key] : undefined,
    );
  }
  return value;
}

/** The object with each key that isn't one of `known` renamed to the one it stands for, unless the object has that too. */
export function use_known_names(value: Record<string, unknown>, known: Record<string, unknown>) {
  const keys = Object.keys(value);
  if (keys.every((key) => Object.hasOwn(known, key))) return value;

  const taken = new Set(keys);
  const entries = keys.map((key) => {
    const name = find_known_name(key, known);
    if (name === undefined || (name !== key && taken.has(name))) return [key, value[key]] as const;
    taken.add(name);
    return [name, value[key]] as const;
  });
  return Object.fromEntries(entries);
}

/** The one of `known` that a name in an export stands for: itself, another spelling of it or one of its `other_names`. */
export function find_known_name(name: string, known: Record<string, unknown>): string | undefined {
  return Object.hasOwn(known, name) ? name : get_name_lookup(known).get(to_loose_name(name));
}

/** TXT exports in British English have "Favourite Videos" for "Favorite Videos". */
export function to_loose_name(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "")
    .replace("favourite", "favorite");
}

export function build_empty_value(schema: z.core.$ZodType): unknown {
  const def = get_def(schema);
  switch (def.type) {
    case "object":
      return Object.fromEntries(Object.entries(def.shape).map(([key, child]) => [key, build_empty_value(child)]));
    case "array":
      return [];
    case "record":
      return {};
    case "string":
      return "";
    case "number":
      return 0;
    case "boolean":
      return false;
    case "optional":
      return undefined;
    case "catch":
      return build_empty_value(def.innerType);
    case "union": {
      const [first_option] = def.options;
      return first_option ? build_empty_value(first_option) : null;
    }
    default:
      return null;
  }
}

export function get_def(schema: z.core.$ZodType): Zod_Def {
  return (schema as z.core.$ZodTypes)._zod.def;
}

function read_node(schema: z.core.$ZodType, value: unknown, path: string[], lost: Set<string>): unknown {
  const def = get_def(schema);
  switch (def.type) {
    case "string":
      if (typeof value === "string") return value;
      if (typeof value === "number" && "coerce" in def && def.coerce) return String(value);
      break;
    case "number":
      if (typeof value === "number") return value;
      if (typeof value === "string" && NUMBER_PATTERN.test(value.trim())) return Number(value);
      break;
    case "unknown":
      return value;
    case "optional": {
      const result = read_node(def.innerType, value, path, lost);
      return result === UNREADABLE ? undefined : result;
    }
    case "catch": {
      const result = read_node(def.innerType, value, path, lost);
      return result === UNREADABLE ? z.parse(schema, undefined) : result;
    }
    case "object": {
      if (!is_plain_object(value)) break;
      const data: Record<string, unknown> = {};
      let is_readable = true;
      for (const key in def.shape) {
        const field = read_child(def.shape[key]!, Object.hasOwn(value, key) ? value[key] : undefined, key, path, lost);
        if (field === UNREADABLE) is_readable = false;
        else data[key] = field;
      }
      return is_readable ? data : UNREADABLE;
    }
    case "array": {
      if (!Array.isArray(value)) break;
      const items = value.map((item) => read_child(def.element, item, "[]", path, lost));
      const readable = items.filter((item) => item !== UNREADABLE);
      return is_mostly_unreadable(readable.length, items.length) ? UNREADABLE : readable;
    }
    case "record": {
      if (!is_plain_object(value)) break;
      const entries = Object.entries(value).map(
        ([key, item]) => [key, read_child(def.valueType, item, "*", path, lost)] as const,
      );
      const readable = entries.filter(([, item]) => item !== UNREADABLE);
      return is_mostly_unreadable(readable.length, entries.length) ? UNREADABLE : Object.fromEntries(readable);
    }
    default:
      throw new Error(`read_value: unsupported schema type "${def.type}" at ${path.join(" > ")}`);
  }
  lost.add(to_path_key(path));
  return UNREADABLE;
}

function read_child(schema: z.core.$ZodType, value: unknown, segment: string, path: string[], lost: Set<string>) {
  path.push(segment);
  const result = read_node(schema, value, path, lost);
  path.pop();
  return result;
}

function is_mostly_unreadable(readable_count: number, count: number): boolean {
  return readable_count * 2 < count;
}

/** The object itself when nothing in it changes: a watch history holds hundreds of thousands that don't. */
function tidy_fields(value: Record<string, unknown>, get_schema: (key: string) => z.core.$ZodType | undefined) {
  let tidied = value;
  for (const key of Object.keys(value)) {
    const schema = get_schema(key);
    const child = schema ? tidy_value(schema, value[key]) : value[key];
    if (child === value[key]) continue;
    if (tidied === value) tidied = { ...value };
    tidied[key] = child;
  }
  return tidied;
}

/** Every spelling `to_loose_name` gives the known names and their `other_names`, with the known name it stands for. */
function get_name_lookup(known: Record<string, unknown>): Map<string, string> {
  const cached = name_lookups.get(known);
  if (cached) return cached;

  const lookup = new Map<string, string>();
  const add = (spelling: string, name: string) => {
    if (!lookup.has(to_loose_name(spelling))) lookup.set(to_loose_name(spelling), name);
  };
  const names = Object.keys(known);
  names.forEach((name) => add(name, name));
  names.forEach((name) => other_names.get(name)?.forEach((other) => add(other, name)));
  name_lookups.set(known, lookup);
  return lookup;
}
