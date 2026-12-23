/** Common presentation for tactical canvas and DOM overlays. */
export function fieldContrast(hud: HTMLElement, night: number) {
  const current = hud.dataset.light;
  // Hysteresis prevents rapid switching as the sun crosses the threshold.
  const light =
    night > 0.58 ? "night" : night < 0.42 ? "day" : (current ?? "day");
  if (current !== light) hud.dataset.light = light;
}

export function objectiveBadge(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  team: string,
) {
  ctx.beginPath();
  ctx.moveTo(x, y - 8);
  ctx.lineTo(x + 7, y - 4);
  ctx.lineTo(x + 7, y + 5);
  ctx.lineTo(x, y + 8);
  ctx.lineTo(x - 7, y + 5);
  ctx.lineTo(x - 7, y - 4);
  ctx.closePath();
  ctx.fillStyle = "#0b2036";
  ctx.fill();
  ctx.strokeStyle = team;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

export function tintChart(ctx: CanvasRenderingContext2D, size: number) {
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  ctx.fillStyle = "rgba(255,218,153,.28)";
  ctx.fillRect(0, 0, size, size);
  ctx.strokeStyle = "rgba(10,33,56,.19)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 1; i < 6; i++) {
    const t = Math.round((size * i) / 6) + 0.5;
    ctx.moveTo(0, t);
    ctx.lineTo(size, t);
    ctx.moveTo(t, 0);
    ctx.lineTo(t, size);
  }
  ctx.stroke();
  ctx.restore();
}
