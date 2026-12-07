export type Json_Type_Name = "string" | "number" | "boolean" | "null" | "array" | "object" | "undefined";

/** Fixed order for lists of type names, e.g. "array | object | null". */
export const JSON_TYPE_ORDER: Json_Type_Name[] = [
  "string",
  "number",
  "boolean",
  "array",
  "object",
  "null",
  "undefined",
];

const MAX_SAMPLED_ITEMS = 200;

export function get_json_type_name(value: unknown): Json_Type_Name {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  const type = typeof value;
  if (type === "string" || type === "number" || type === "boolean" || type === "undefined") return type;
  if (type === "bigint") return "number";
  return "object";
}

export function is_plain_object(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function sample_items<T>(items: T[], max_items = MAX_SAMPLED_ITEMS): T[] {
  if (items.length <= max_items) return items;
  const step = items.length / max_items;
  return Array.from({ length: max_items }, (_, index) => items[Math.floor(index * step)]!);
}
