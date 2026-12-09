import { z } from "zod";
import { newer_layout_locations, newer_layout_owners, other_names } from "@/stores/constants";
import { EXPORT_TERMS, mask_field_name } from "@/stores/field_names";
import { DATA_KEY, type Field_Shape, is_publishable_shape } from "@/stores/field_shape";
import { JSON_TYPE_ORDER, type Json_Type_Name } from "@/stores/json_types";
import { TikTok_Data_Schema } from "@/types/TikTok_Data_Schema";
import { MAX_SEGMENT_LENGTH, REPORT_LOGIC_VERSION, SCHEMA_KEY_PATTERN } from "./report_constants";
import type { Report_Item } from "./report_wire_schema";

export type Schema_Node = z.ZodType;
export type Root_Schema = z.ZodObject;
export type Item_Check = "valid" | "stale" | "invalid";

const SUPPORTED_NODE_TYPES = new Set([
  "object",
  "array",
  "record",
  "string",
  "number",
  "boolean",
  "null",
  "nullable",
  "optional",
  "union",
  "unknown",
]);

const FNV_OFFSET = BigInt("0xcbf29ce484222325");
const FNV_PRIME = BigInt("0x100000001b3");
const MASK_64 = BigInt("0xffffffffffffffff");

const fingerprints = new WeakMap<Root_Schema, string>();

/**
 * Walks the whole schema and throws on any node type the walker can't reason about, or on a key that could not be
 * published verbatim. The server calls this once at module load and answers 503 if it throws (fail closed).
 */
export function assert_walker_supports_schema(root: Root_Schema = TikTok_Data_Schema): void {
  visit_schema(root, [], (node, path) => {
    const type = node.def.type;
    if (!SUPPORTED_NODE_TYPES.has(type)) {
      throw new Error(`schema_walker: unsupported node type "${type}" at ${format_path(path)}`);
    }
    if (type === "object") {
      for (const key of Object.keys(get_shape(node))) {
        if (!is_publishable_key(key)) throw new Error(`schema_walker: unpublishable key at ${format_path(path)}`);
      }
    }
  });
}

/**
 * Resolves a normalised path ("[]" for array positions, "*" for record positions) below a section.
 * Returns the schema node at the end of the path, or null when any segment does not exist in the schema.
 */
export function resolve_path(
  section: string,
  path: readonly string[],
  root: Root_Schema = TikTok_Data_Schema,
): Schema_Node | null {
  const shape = get_shape(root);
  if (!Object.hasOwn(shape, section)) return null;

  let node: Schema_Node = as_node(shape[section]);
  for (const segment of path) {
    const next = step_into(node, segment);
    if (!next) return null;
    node = next;
  }
  return node;
}

/** True when the schema node would accept a value of the given JSON type. */
export function node_accepts(node: Schema_Node, type: Json_Type_Name): boolean {
  switch (node.def.type) {
    case "string":
    case "number":
    case "boolean":
    case "null":
      return node.def.type === type;
    case "object":
    case "record":
      return type === "object";
    case "array":
      return type === "array";
    case "nullable":
      return type === "null" || node_accepts(unwrap_once(node), type);
    case "optional":
      return type === "undefined" || node_accepts(unwrap_once(node), type);
    case "union":
      return get_options(node).some((option) => node_accepts(option, type));
    case "unknown":
      return true;
    default:
      return false;
  }
}

/** Server-derived description of what a node accepts, e.g. "string" or "array | object | null". */
export function describe_expected(node: Schema_Node): string {
  return JSON_TYPE_ORDER.filter((type) => node_accepts(node, type)).join(" | ");
}

/**
 * Re-validates one report item against the schema. "invalid" means the item could not have come from this app's
 * validation (unknown path, path into an `unknown` node, a name with words that aren't known export terms, ...).
 * "stale" means the app already reads it, i.e. the drift was fixed after the client loaded, or that it says nothing
 * about TikTok's format (`is_left_out`).
 */
export function check_report_item(
  item: Report_Item,
  client_fp: string,
  root: Root_Schema = TikTok_Data_Schema,
): Item_Check {
  switch (item.kind) {
    case "missing_section": {
      const node = resolve_path(item.section, [], root);
      if (!node) return "invalid";
      return is_left_out(item) || node_accepts(node, item.received) ? "stale" : "valid";
    }
    case "invalid_subsection": {
      const node = resolve_path(item.section, item.path, root);
      if (!node || unwrap_all(node).def.type === "unknown") return "invalid";
      if (item.share && !item.path.some((segment) => segment === "[]" || segment === DATA_KEY)) return "invalid";
      if (!is_shape_of(item.shape, item.received)) return "invalid";
      return is_left_out(item) ||
        node_accepts(node, item.received) ||
        (item.received === "null" && is_list_or_map(node))
        ? "stale"
        : "valid";
    }
    case "found_elsewhere": {
      const node = resolve_path(item.section, item.path, root);
      if (!node || item.found_in === item.section || resolve_path(item.found_in, item.path, root)) return "invalid";
      if (item.shape && (item.fits || !is_publishable_shape(item.shape))) return "invalid";
      if (is_newer_layout_location(item.section, item.path[0], item.found_in)) return "stale";
      return client_fp === schema_fingerprint(root) ? "valid" : "stale";
    }
    case "unknown_key": {
      const node = resolve_path(item.section, item.path, root);
      if (!node || unwrap_all(node).def.type !== "object") return "invalid";
      if (client_fp !== schema_fingerprint(root)) return "stale";
      const is_place_valid = !item.under || (!item.path.length && newer_layout_owners[item.under] === item.section);
      return is_place_valid && is_publishable_field(item) ? "valid" : "invalid";
    }
    case "undescribed": {
      const node = resolve_path(item.section, item.path, root);
      if (!node) return "invalid";
      if (client_fp !== schema_fingerprint(root)) return "stale";
      return is_undescribed(node) && is_publishable_shape(item.shape) ? "valid" : "invalid";
    }
    case "unknown_section":
      if (client_fp !== schema_fingerprint(root)) return "stale";
      return is_publishable_field(item) ? "valid" : "invalid";
    case "unrecognised_export":
      // Tabs before REPORT_LOGIC_VERSION 4 also counted sections that aren't in the export.
      return client_fp === schema_fingerprint(root) ? "valid" : "stale";
  }
}

/**
 * A section or subsection that isn't in the export at all. TikTok lets people ask for only some of their data, so this
 * says nothing about its format: what TikTok renamed or moved turns up as a new field or section, or as found elsewhere.
 */
function is_left_out(item: Extract<Report_Item, { kind: "missing_section" | "invalid_subsection" }>): boolean {
  return item.received === "undefined" && (item.kind === "missing_section" || item.path.length === 1);
}

/**
 * 16 hex characters identifying the schema's structure, where the newer layout keeps each subsection, the other names
 * the app reads, the words new fields are named in, and REPORT_LOGIC_VERSION. A staleness signal for items about new
 * or moved content and for an unrecognised export, not a security control. Synchronous and memoised.
 */
export function schema_fingerprint(root: Root_Schema = TikTok_Data_Schema): string {
  const cached = fingerprints.get(root);
  if (cached) return cached;

  const lines = [
    `logic|${REPORT_LOGIC_VERSION}`,
    `layout|${JSON.stringify(newer_layout_locations)}`,
    `names|${JSON.stringify([...other_names])}`,
    `terms|${EXPORT_TERMS.join()}`,
  ];
  visit_schema(root, [], (node, path) => lines.push(`${path.join("\u001f")}|${node.def.type}`));
  const fingerprint = fnv1a_64(lines.join("\n"));
  fingerprints.set(root, fingerprint);
  return fingerprint;
}

function is_publishable_field({ name, shape }: { name?: string; shape?: Field_Shape }): boolean {
  if (name !== undefined && name !== DATA_KEY && mask_field_name(name) !== name) return false;
  return !shape || is_publishable_shape(shape);
}

function is_shape_of(shape: Field_Shape | undefined, received: Json_Type_Name): boolean {
  return !shape || (shape.types.join() === received && is_publishable_shape(shape));
}

/** Where the app reads null as an empty list or map (`tidy_value`). */
function is_list_or_map(node: Schema_Node): boolean {
  const { type } = unwrap_all(node).def;
  return type === "array" || type === "record";
}

/** A list or map the schema accepts with any contents. */
function is_undescribed(node: Schema_Node): boolean {
  const inner = unwrap_all(node);
  if (inner.def.type === "union") return get_options(inner).some(is_undescribed);
  const child = step_container(inner, inner.def.type === "array" ? "[]" : DATA_KEY);
  return inner.def.type !== "object" && child !== null && unwrap_all(child).def.type === "unknown";
}

function is_newer_layout_location(section: string, subsection: string, key: string): boolean {
  const locations: Partial<Record<string, Partial<Record<string, string[]>>>> = newer_layout_locations;
  return locations[section]?.[subsection]?.includes(key) ?? false;
}

/** FNV-1a 64 over the UTF-8 bytes of the text, as 16 lowercase hex characters. */
export function fnv1a_64(text: string): string {
  let hash = FNV_OFFSET;
  for (const byte of new TextEncoder().encode(text)) {
    hash ^= BigInt(byte);
    hash = (hash * FNV_PRIME) & MASK_64;
  }
  return hash.toString(16).padStart(16, "0");
}

function visit_schema(node: Schema_Node, path: string[], on_node: (node: Schema_Node, path: string[]) => void) {
  on_node(node, path);
  switch (node.def.type) {
    case "object":
      for (const [key, child] of Object.entries(get_shape(node))) visit_schema(as_node(child), [...path, key], on_node);
      break;
    case "array":
      visit_schema(as_node((node as z.ZodArray).element), [...path, "[]"], on_node);
      break;
    case "record":
      visit_schema(as_node((node as z.ZodRecord).valueType), [...path, "*"], on_node);
      break;
    case "nullable":
    case "optional":
      visit_schema(unwrap_once(node), path, on_node);
      break;
    case "union":
      for (const option of get_options(node)) visit_schema(option, path, on_node);
      break;
  }
}

function step_into(node: Schema_Node, segment: string): Schema_Node | null {
  const inner = unwrap_all(node);
  if (inner.def.type !== "union") return step_container(inner, segment);

  const [match, ...other_matches] = get_options(inner)
    .map(unwrap_all)
    .filter((option) => step_container(option, segment) !== null);
  return match && other_matches.length === 0 ? step_container(match, segment) : null;
}

function step_container(node: Schema_Node, segment: string): Schema_Node | null {
  switch (node.def.type) {
    case "object": {
      const shape = get_shape(node);
      return Object.hasOwn(shape, segment) ? as_node(shape[segment]) : null;
    }
    case "array":
      return segment === "[]" ? as_node((node as z.ZodArray).element) : null;
    case "record":
      return segment === "*" ? as_node((node as z.ZodRecord).valueType) : null;
    default:
      return null;
  }
}

function unwrap_all(node: Schema_Node): Schema_Node {
  let current = node;
  while (current.def.type === "nullable" || current.def.type === "optional") current = unwrap_once(current);
  return current;
}

function unwrap_once(node: Schema_Node): Schema_Node {
  return as_node((node as z.ZodNullable | z.ZodOptional).unwrap());
}

function get_shape(node: Schema_Node): Record<string, unknown> {
  return (node as z.ZodObject).shape;
}

function get_options(node: Schema_Node): Schema_Node[] {
  return (node as z.ZodUnion).options.map(as_node);
}

function as_node(value: unknown): Schema_Node {
  const def = (value as { def?: { type?: unknown } } | null)?.def;
  if (typeof def?.type !== "string") throw new Error("schema_walker: node without a public def");
  return value as Schema_Node;
}

function is_publishable_key(key: string): boolean {
  return key.length <= MAX_SEGMENT_LENGTH && SCHEMA_KEY_PATTERN.test(key);
}

function format_path(path: string[]): string {
  return path.length ? path.join(" > ") : "root";
}
