type Handler = (data: any) => void;

/** Minimal event bus. The simulation emits; renderer, audio and UI listen. */
export class EventBus {
  private map = new Map<string, Handler[]>();
  on(type: string, h: Handler) {
    let l = this.map.get(type);
    if (!l) this.map.set(type, (l = []));
    l.push(h);
  }
  emit(type: string, data?: any) {
    const l = this.map.get(type);
    if (l) for (let i = 0; i < l.length; i++) l[i](data);
  }
  clear() {
    this.map.clear();
  }
}
