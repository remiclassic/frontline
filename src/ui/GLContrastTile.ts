/** HUD sampling only. Resolve MSAA at native resolution before the scaled
 * blit. Reuse all storage and never wait for the GPU in the render callback. */
export class GLContrastTile {
  private readonly tile: WebGLFramebuffer;
  private readonly color: WebGLRenderbuffer;
  private readonly resolved: WebGLFramebuffer;
  private readonly full: WebGLRenderbuffer;
  private readonly pack: WebGLBuffer;
  private readonly bytes: Uint8Array;
  private lost = false;
  private readonly invalidate = () => { this.lost = true; };
  private w = 0;
  private h = 0;

  constructor(readonly gl: WebGL2RenderingContext, private width: number, private height: number) {
    this.tile = gl.createFramebuffer()!;
    this.color = gl.createRenderbuffer()!;
    this.resolved = gl.createFramebuffer()!;
    this.full = gl.createRenderbuffer()!;
    this.pack = gl.createBuffer()!;
    this.bytes = new Uint8Array(width * height * 4);
    if (!this.tile || !this.color || !this.resolved || !this.full || !this.pack) {
      this.dispose();
      throw Error("No contrast storage");
    }
    gl.canvas.addEventListener("webglcontextlost", this.invalidate);
  }

  private allocate(fb: WebGLFramebuffer, rb: WebGLRenderbuffer, w: number, h: number) {
    const g = this.gl;
    g.bindFramebuffer(g.DRAW_FRAMEBUFFER, fb);
    g.bindRenderbuffer(g.RENDERBUFFER, rb);
    g.renderbufferStorage(g.RENDERBUFFER, g.RGBA8, w, h);
    g.framebufferRenderbuffer(g.DRAW_FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, rb);
    if (g.checkFramebufferStatus(g.DRAW_FRAMEBUFFER) !== g.FRAMEBUFFER_COMPLETE)
      throw Error("Incomplete contrast target");
  }

  // isFramebuffer can force a synchronous GPU process round trip under load.
  // Context restoration invalidates every resource, even with the same GL object.
  get valid() { return !this.lost; }

  async pixels() {
    const g = this.gl, w = g.drawingBufferWidth, h = g.drawingBufferHeight;
    if (!w || !h || g.isContextLost()) return;
    const read = g.getParameter(g.READ_FRAMEBUFFER_BINDING);
    const draw = g.getParameter(g.DRAW_FRAMEBUFFER_BINDING);
    const rb = g.getParameter(g.RENDERBUFFER_BINDING);
    const pack = g.getParameter(g.PIXEL_PACK_BUFFER_BINDING);
    const scissor = g.isEnabled(g.SCISSOR_TEST);
    let fence: WebGLSync | null;
    try {
      if (scissor) g.disable(g.SCISSOR_TEST);
      g.bindBuffer(g.PIXEL_PACK_BUFFER, this.pack);
      if (!this.w) {
        this.allocate(this.tile, this.color, this.width, this.height);
        g.bufferData(g.PIXEL_PACK_BUFFER, this.bytes.length, g.STREAM_READ);
      }
      g.bindFramebuffer(g.READ_FRAMEBUFFER, null);
      if (g.getContextAttributes()?.antialias) {
        if (this.w !== w || this.h !== h) this.allocate(this.resolved, this.full, w, h);
        g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.resolved);
        g.blitFramebuffer(0, 0, w, h, 0, 0, w, h, g.COLOR_BUFFER_BIT, g.NEAREST);
        g.bindFramebuffer(g.READ_FRAMEBUFFER, this.resolved);
      }
      this.w = w;
      this.h = h;
      g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.tile);
      // Flip during the blit so the first row corresponds to DOM top.
      g.blitFramebuffer(0, 0, w, h, 0, this.height, this.width, 0, g.COLOR_BUFFER_BIT, g.LINEAR);
      g.bindFramebuffer(g.READ_FRAMEBUFFER, this.tile);
      g.readPixels(0, 0, this.width, this.height, g.RGBA, g.UNSIGNED_BYTE, 0);
      fence = g.fenceSync(g.SYNC_GPU_COMMANDS_COMPLETE, 0);
    } finally {
      g.bindBuffer(g.PIXEL_PACK_BUFFER, pack);
      g.bindFramebuffer(g.READ_FRAMEBUFFER, read);
      g.bindFramebuffer(g.DRAW_FRAMEBUFFER, draw);
      g.bindRenderbuffer(g.RENDERBUFFER, rb);
      if (scissor) g.enable(g.SCISSOR_TEST);
    }
    if (!fence) throw Error("No contrast fence");
    try {
      // Submit the copy now. Poll before later frames can queue behind it.
      g.flush();
      const until = performance.now() + 105;
      for (;;) {
        await new Promise(resolve => setTimeout(resolve, 1));
        if (!this.valid || g.isContextLost() || performance.now() > until) return;
        const status = g.clientWaitSync(fence, 0, 0);
        if (status === g.WAIT_FAILED) throw Error("Contrast read failed");
        if (status !== g.TIMEOUT_EXPIRED) break;
      }
      const prev = g.getParameter(g.PIXEL_PACK_BUFFER_BINDING);
      try {
        g.bindBuffer(g.PIXEL_PACK_BUFFER, this.pack);
        g.getBufferSubData(g.PIXEL_PACK_BUFFER, 0, this.bytes);
      } finally { g.bindBuffer(g.PIXEL_PACK_BUFFER, prev); }
      return new Uint8ClampedArray(this.bytes.buffer);
    } finally { g.deleteSync(fence); }
  }

  dispose() {
    const g = this.gl;
    g.canvas.removeEventListener("webglcontextlost", this.invalidate);
    g.deleteFramebuffer(this.tile);
    g.deleteFramebuffer(this.resolved);
    g.deleteRenderbuffer(this.color);
    g.deleteRenderbuffer(this.full);
    g.deleteBuffer(this.pack);
  }
}
