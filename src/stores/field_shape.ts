import { MASKED_WORD, mask_field_name } from "./field_names";
import { JSON_TYPE_ORDER, Json_Type_Name, get_json_type_name, is_plain_object, sample_items } from "./json_types";

/**
 * The structure of a value the schema doesn't describe: type names and field names, never values. `types` lists every
 * type seen ("undefined": some objects leave the field out). `fields` has the single key "*" when an object looks keyed
 * by data (usernames, ids, dates) instead of by field names. `cut` marks contents left out for size.
 */
export type Field_Shape = {
  types: Json_Type_Name[];
  fields?: Record<string, Field_Shape>;
  items?: Field_Shape;
  cut?: true;
};

export const DATA_KEY = "*";
export const MAX_SHAPE_NODES = 60;
const MAX_SHAPE_LEVELS = 8;
const MAX_NAMED_FIELDS = 40;
const MAX_SHAPE_ITEMS = 50;

export function describe_shape(value: unknown, levels = MAX_SHAPE_LEVELS): Field_Shape {
  const types = [get_json_type_name(value)];
  const children = Array.isArray(value) ? value : is_plain_object(value) ? Object.values(value) : [];
  if (!children.length) return { types };
  if (levels === 0) return { types, cut: true };

  if (Array.isArray(value)) return { types, items: describe_all(value, levels - 1) };

  const keys = Object.keys(value as Record<string, unknown>);
  if (is_keyed_by_data(keys)) return { types, fields: { [DATA_KEY]: describe_all(children, levels - 1) } };

  const shapes = children.map((child) => describe_shape(child, levels - 1));
  if (is_same_structure(shapes)) return { types, fields: { [DATA_KEY]: merge_all(shapes) } };

  const fields = new Map<string, Field_Shape>();
  keys.forEach((key, index) => {
    const name = mask_field_name(key);
    const existing = fields.get(name);
    fields.set(name, existing ? merge_shapes(existing, shapes[index]!) : shapes[index]!);
  });
  return { types, fields: Object.fromEntries(fields) };
}

/** The structure that covers both: every type either has, and fields only one of them has marked as sometimes missing. */
export function merge_shapes(a: Field_Shape, b: Field_Shape): Field_Shape {
  const types = JSON_TYPE_ORDER.filter((type) => a.types.includes(type) || b.types.includes(type));
  if (a.cut || b.cut) return { types, cut: true };

  const fields = merge_fields(a, b);
  const items = a.items && b.items ? merge_shapes(a.items, b.items) : (a.items ?? b.items);
  return { types, ...(fields && { fields }), ...(items && { items }) };
}

/** Leaves out the deepest levels until the shape has at most `MAX_SHAPE_NODES` nodes. */
export function limit_shape(shape: Field_Shape): Field_Shape {
  let limited = shape;
  for (let levels = MAX_SHAPE_LEVELS; count_nodes(limited) > MAX_SHAPE_NODES; levels--) {
    limited = cut_below(shape, levels - 1);
  }
  return limited;
}

/** Whether a shape could have come from `describe_shape`, so a forged report can't publish free text through one. */
export function is_publishable_shape(shape: Field_Shape): boolean {
  return count_nodes(shape) <= MAX_SHAPE_NODES && is_well_formed(shape, MAX_SHAPE_LEVELS);
}

function describe_all(values: unknown[], levels: number): Field_Shape {
  return merge_all(sample_items(values, MAX_SHAPE_ITEMS).map((value) => describe_shape(value, levels)));
}

function merge_all(shapes: Field_Shape[]): Field_Shape {
  return shapes.reduce(merge_shapes);
}

/**
 * Below a new field nothing says whether an object is keyed by field names or by data, such as usernames, order ids or
 * "Chat History with ...:". Field names are made of export terms: when more than a quarter of the keys have none, or one
 * reads like a label, no key is named, not even in part.
 */
function is_keyed_by_data(keys: string[]): boolean {
  if (keys.length > MAX_NAMED_FIELDS || keys.some((key) => key.trim().endsWith(":"))) return true;
  return keys.filter((key) => mask_field_name(key) === MASKED_WORD).length > keys.length / 4;
}

/** Entries with the same non-trivial contents are a map keyed by data, even when the keys are ordinary words. */
function is_same_structure(shapes: Field_Shape[]): boolean {
  const [first, ...others] = shapes;
  if (!first || !others.length || !(first.fields || first.items || first.cut)) return false;
  const text = JSON.stringify(first);
  return others.every((shape) => JSON.stringify(shape) === text);
}

function merge_fields(a: Field_Shape, b: Field_Shape): Record<string, Field_Shape> | undefined {
  if (!a.fields && !b.fields) return undefined;
  if (!a.types.includes("object")) return b.fields;
  if (!b.types.includes("object")) return a.fields;

  const a_fields = new Map(Object.entries(a.fields ?? {}));
  const b_fields = new Map(Object.entries(b.fields ?? {}));
  const names = [...new Set([...a_fields.keys(), ...b_fields.keys()])];

  if (names.includes(DATA_KEY) || names.length > MAX_NAMED_FIELDS) {
    const merged = merge_all([...a_fields.values(), ...b_fields.values()]);
    return { [DATA_KEY]: { ...merged, types: merged.types.filter((type) => type !== "undefined") } };
  }
  return Object.fromEntries(
    names.map((name) => [
      name,
      merge_shapes(a_fields.get(name) ?? { types: ["undefined"] }, b_fields.get(name) ?? { types: ["undefined"] }),
    ]),
  );
}

function count_nodes(shape: Field_Shape): number {
  return get_children(shape).reduce((count, child) => count + count_nodes(child), 1);
}

function cut_below(shape: Field_Shape, levels: number): Field_Shape {
  if (!shape.fields && !shape.items) return shape;
  if (levels <= 0) return { types: shape.types, cut: true };
  return {
    types: shape.types,
    ...(shape.fields && {
      fields: Object.fromEntries(
        Object.entries(shape.fields).map(([name, child]) => [name, cut_below(child, levels - 1)]),
      ),
    }),
    ...(shape.items && { items: cut_below(shape.items, levels - 1) }),
  };
}

function is_well_formed(shape: Field_Shape, levels: number): boolean {
  const names = Object.keys(shape.fields ?? {});
  const has_contents = shape.fields !== undefined || shape.items !== undefined;
  return (
    shape.types.join() === JSON_TYPE_ORDER.filter((type) => shape.types.includes(type)).join() &&
    (!shape.fields || shape.types.includes("object")) &&
    (!shape.items || shape.types.includes("array")) &&
    (!shape.cut || (!has_contents && (shape.types.includes("object") || shape.types.includes("array")))) &&
    (!has_contents || levels > 0) &&
    (names.join() === DATA_KEY || names.every((name) => mask_field_name(name) === name)) &&
    get_children(shape).every((child) => is_well_formed(child, levels - 1))
  );
}

function get_children(shape: Field_Shape): Field_Shape[] {
  return [...Object.values(shape.fields ?? {}), ...(shape.items ? [shape.items] : [])];
}
