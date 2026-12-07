import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { format_shape_lines } from "@/lib/schema_report/render_rows";
import {
  type Field_Shape,
  MAX_SHAPE_NODES,
  describe_shape,
  is_publishable_shape,
  limit_shape,
  merge_shapes,
} from "@/stores/field_shape";

const format = (value: unknown) => format_shape_lines(describe_shape(value)).join("\n");

describe("describe_shape", () => {
  test("describes structure without values, and marks fields some items leave out", () => {
    const value = {
      RewardList: [
        { Date: "2026-12-07", Amount: 3, Link: null },
        { Date: "2026-12-06", Link: "https://secret.example" },
      ],
      Total: 2,
    };
    assert.equal(
      format(value),
      "{ RewardList: { Date: string, Amount?: number, Link: string | null }[], Total: number }",
    );
  });

  test("masks single words in field names", () => {
    assert.equal(
      format({ order_date: "", order_number: "", total_price: "", zorble_status: "", order_zorble: {} }),
      '{ order_date: string, order_number: string, total_price: string, "?_status": string, "order_?": {} }',
    );
  });

  test("names no key of an object keyed by data", () => {
    const message = { Date: "", Content: "" };
    const contents = "{ *: { Date: string, Content: string }[] }";
    assert.equal(format({ alice: [message], bob: [message] }), contents);
    assert.equal(format({ "576461234": [message] }), contents);
    assert.equal(format({ "Chat History with music fan:": [message] }), contents, "a label, even in known words");
    assert.equal(format({ music: [message], videos: [message] }), contents, "known words with the same contents");
    assert.equal(format([{ Name: 1 }, { alice: 2 }]), "{ *: number }[]", "one such item is enough for a list");
  });

  test("stays within the size a report accepts and says where it left contents out", () => {
    let deep: unknown = "secret";
    for (let level = 0; level < 20; level++) deep = { List: [deep] };
    assert.match(format(deep), /\{ \.\.\. \}|\[ \.\.\. \]/);
    assert.ok(is_publishable_shape(limit_shape(describe_shape(deep))));

    const item = Object.fromEntries(["Date", "Link", "Name", "Title", "Status"].map((key) => [key, ""]));
    const names = [
      "Order",
      "Reward",
      "Video",
      "Sound",
      "Effect",
      "Product",
      "Photo",
      "Comment",
      "Post",
      "Gift",
      "Coin",
    ];
    const wide = Object.fromEntries(names.map((name, index) => [name, { ...item, [`${name} List`]: index }]));
    const limited = limit_shape(describe_shape(wide));
    assert.ok(!is_publishable_shape(describe_shape(wide)));
    assert.ok(is_publishable_shape(limited));
    assert.ok(Object.keys(limited.fields ?? {}).length <= MAX_SHAPE_NODES);
    assert.match(format_shape_lines(limited).join("\n"), /Order: \{ \.\.\. \},/);
  });
});

describe("merge_shapes", () => {
  test("covers both shapes in either order", () => {
    const empty = describe_shape({ List: null });
    const filled = describe_shape({ List: [{ Date: "" }], Count: 1 });
    const lines = ["{ List: { Date: string }[] | null, Count?: number }"];
    assert.deepEqual(format_shape_lines(merge_shapes(empty, filled)), lines);
    assert.deepEqual(merge_shapes(filled, empty), merge_shapes(empty, filled));
    assert.deepEqual(merge_shapes(filled, filled), filled);
  });
});

describe("is_publishable_shape", () => {
  test("rejects shapes describe_shape can't produce", () => {
    const cases: Field_Shape[] = [
      { types: ["null", "string"] },
      { types: ["string", "string"] },
      { types: ["string"], fields: { Date: { types: ["string"] } } },
      { types: ["object"], items: { types: ["string"] } },
      { types: ["string"], cut: true },
      { types: ["object"], fields: { alice: { types: ["string"] } } },
      { types: ["object"], fields: { "*": { types: ["string"] }, Date: { types: ["string"] } } },
    ];
    for (const shape of cases) assert.equal(is_publishable_shape(shape), false, JSON.stringify(shape));
  });
});
