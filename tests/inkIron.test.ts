import { describe, expect, it, vi } from "vitest";
import { fieldContrast, objectiveBadge, tintChart } from "../src/ui/InkIron";

describe("Ink & Iron tactical presentation", () => {
  it("holds the active palette during twilight", () => {
    const hud = { dataset: {} } as HTMLElement;
    const states = [0.5, 0.6, 0.5, 0.43, 0.4, 0.52].map((n) => {
      fieldContrast(hud, n);
      return hud.dataset.light;
    });
    expect(states).toEqual(["day", "night", "night", "night", "day", "day"]);
  });
  it("restores the map canvas before drawing team markers", () => {
    const ctx = {
      save: vi.fn(),
      restore: vi.fn(),
      fillRect: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      stroke: vi.fn(),
      closePath: vi.fn(),
      fill: vi.fn(),
    } as unknown as CanvasRenderingContext2D;
    tintChart(ctx, 192);
    expect(ctx.save).toHaveBeenCalledOnce();
    expect(ctx.restore).toHaveBeenCalledOnce();
    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 192, 192);
    objectiveBadge(ctx, 9, 9, "#9bc1ff");
    expect(ctx.strokeStyle).toBe("#9bc1ff");
    expect(ctx.moveTo).toHaveBeenLastCalledWith(9, 1);
  });
});
