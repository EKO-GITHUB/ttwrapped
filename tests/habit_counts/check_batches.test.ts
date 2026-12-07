import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { create_random } from "@/demo_data_generator/create_random";
import { Habit_Steps } from "@/lib/habit_counts/scales";
import { add_up, count, find_shifts } from "@/lib/habit_counts/server/check_batches";
import { Batch, add_to_counts, parse_counts } from "@/lib/habit_counts/server/counts_file";

const { next: random } = create_random(7);
const usual = (): Habit_Steps => ({ likes: 3 + Math.floor(random() * 5), posts: random() < 0.6 ? 0 : 2 });

describe("checking the counts for changes in TikTok's file", () => {
  test("months in which nothing changed are alike", async () => {
    const batches = await Promise.all(["01", "02", "03", "04"].map((month) => create_batch(month, 400, usual)));
    assert.deepEqual(find_shifts(batches), []);
    assert.equal(count(add_up(batches).likes), 1600);
  });

  test("finds a list that TikTok began to leave empty, which looks like somebody without any", async () => {
    const batches = [
      await create_batch("01", 400, usual),
      await create_batch("02", 150, () => ({ ...usual(), ...(random() < 0.5 && { likes: 0 }) })),
    ];
    const [shift, ...others] = find_shifts(batches);
    assert.deepEqual([shift?.kind, shift?.from, shift?.scale, shift?.before], ["steps", "2027-02", "likes", 0]);
    assert.ok(shift && shift.now > 0.3);
    assert.deepEqual(others, []);
  });

  test("finds a habit that most files no longer have in a known form", async () => {
    const batches = [
      await create_batch("01", 400, usual),
      await create_batch("02", 150, () => ({ posts: usual().posts })),
    ];
    assert.deepEqual(find_shifts(batches), [{ kind: "people", from: "2027-02", scale: "likes", before: 1, now: 0 }]);
  });

  test("says nothing about a few people", async () => {
    const batches = [await create_batch("01", 400, usual), await create_batch("02", 99, () => ({ likes: 0 }))];
    assert.deepEqual(find_shifts(batches), []);
  });
});

async function create_batch(month: string, people: number, share: () => Habit_Steps): Promise<Batch> {
  let text: string | null = null;
  const file = {
    read: () => Promise.resolve(text === null ? null : { text, version: "" }),
    write: (next: string) => {
      text = next;
      return Promise.resolve(true);
    },
  };
  for (let person = 0; person < people; person++) {
    const day = String(1 + Math.floor(person / 50)).padStart(2, "0");
    await add_to_counts(file, share(), new Date(`2027-${month}-${day}T12:00:00Z`));
  }
  return parse_counts(text ?? "").batches[0]!;
}
