import { describe, it, expect } from "vitest";
import { luminance, tone } from "../src/ui/SceneContrast";
describe("local printed HUD contrast", () => {
  const dark = { light: false, age: 0, opacity: 1 };
  it("linearizes the sampled image", () => {
    expect(luminance(255, 255, 255)).toBeCloseTo(1);
    expect(luminance(128, 128, 128)).toBeCloseTo(0.216, 3);
  });
  it("rejects flashes and holds polarity at dusk", () => {
    let x = tone(dark, 0, 1, 1);
    expect(tone(x, 0, 0, 0).age).toBe(0);
    x = tone(x, 0.8, 0.9, 1);
    expect(x.light).toBe(false);
    x = tone(x, 0.8, 0.9, 1);
    expect(x.light).toBe(true);
    expect(tone(x, 0, 0.4, 1).light).toBe(true);
    expect(tone(x, 0, 0.4, 1).opacity).toBeGreaterThanOrEqual(0.98);
  });
  it("meets 4.5 to 1 across the sample range including smoke and flash extremes", () => {
    const n = luminance(16, 36, 61),
      p = luminance(245, 229, 197);
    for (const light of [false, true])
      for (let v = 0; v <= 100; v++) {
        const l = v / 100;
        const state = tone({ light, age: 0, opacity: 0 }, l, l, l);
        const background =
          state.opacity * (state.light ? p : n) + (1 - state.opacity) * l;
        const ratio = state.light
          ? (background + 0.05) / (n + 0.05)
          : (p + 0.05) / (background + 0.05);
        expect(ratio).toBeGreaterThanOrEqual(4.5);
      }
  });
});
