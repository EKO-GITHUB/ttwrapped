import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { create_wheel_steps, get_swipe_direction } from "@/components/slideshow/swipe";

const HEIGHT = 800;

describe("get_swipe_direction", () => {
  test("goes on when the finger moved up and back when it moved down", () => {
    assert.equal(get_swipe_direction(-300, 0, HEIGHT), 1);
    assert.equal(get_swipe_direction(300, 0, HEIGHT), -1);
  });

  test("stays after a short, slow movement, but not after a short, quick one", () => {
    assert.equal(get_swipe_direction(-60, -0.1, HEIGHT), null);
    assert.equal(get_swipe_direction(-60, -0.8, HEIGHT), 1);
    assert.equal(get_swipe_direction(60, 0.8, HEIGHT), -1);
    assert.equal(get_swipe_direction(0, 0.8, HEIGHT), null);
  });

  test("stays when the finger quickly went back before it was lifted", () => {
    assert.equal(get_swipe_direction(-300, 0.8, HEIGHT), null);
    assert.equal(get_swipe_direction(300, -0.8, HEIGHT), null);
  });
});

describe("create_wheel_steps", () => {
  test("takes one step for each notch of a wheel", () => {
    const read = create_wheel_steps();
    assert.equal(read(100, 1000), 1);
    assert.equal(read(100, 1300), 1);
    assert.equal(read(-100, 1600), -1);
  });

  test("takes one step for a touchpad that goes on by itself", () => {
    const read = create_wheel_steps();
    const steps = [4, 12, 40, 60, 50, 40, 30, 20, 10, 4, 1].map((delta, index) => read(delta, 1000 + index * 16));
    assert.deepEqual(
      steps.filter((step) => step !== null),
      [1],
    );
  });

  test("does nothing for fingers that only rest on a touchpad", () => {
    const read = create_wheel_steps();
    assert.equal(read(2, 1000), null);
    assert.equal(read(-1, 1016), null);
    assert.equal(read(3, 1032), null);
  });

  test("doesn't change the slide with the movement that scrolled a long text to its end", () => {
    const read = create_wheel_steps();
    assert.equal(read(100, 1000, true), null);
    assert.equal(read(100, 1050), null);
    assert.equal(read(100, 1300), 1);
  });
});
