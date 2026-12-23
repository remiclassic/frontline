// Keep one readback surface for the lifetime of this HUD sampler.
let ctx: OffscreenCanvasRenderingContext2D | null = null;
self.onmessage = ({ data: frame }: MessageEvent<ImageBitmap>) => {
  try {
    const { width, height } = frame;
    ctx ??= new OffscreenCanvas(width, height).getContext("2d", {
      willReadFrequently: true,
    });
    if (!ctx) throw Error("No offscreen sampling surface");
    ctx.drawImage(frame, 0, 0);
    const { data } = ctx.getImageData(0, 0, width, height);
    self.postMessage(data, { transfer: [data.buffer] });
  } catch {
    self.postMessage(null);
  } finally {
    frame.close();
  }
};

export {};
