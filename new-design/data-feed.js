// DTK Capital — lớp dữ liệu realtime (data adapter).
// Mặc định chạy chế độ MÔ PHỎNG (random-walk quanh snapshot cơ sở do trang cung cấp).
// Khi có nguồn dữ liệu thật, chọn 1 trong 2 cách:
//   1) feed.connect('wss://your-endpoint/stream')  — mỗi message là JSON partial-snapshot
//   2) feed.push({ indices: [...], heatmap: [...] }) — tự gọi từ mã tích hợp (REST polling, SSE, ...)
// Cấu trúc snapshot:
// { time, indices:[{code,value,prevClose,series[]}], movers:{gain,lose,liq:[{code,price,ref}]},
//   world:[{ic,name,value,change,dp}], fx:[...], heatmap:[{code,pct}], flow:[number], sentiment, portfolio:{total,pct} }
export class DataFeed {
  constructor({ base, interval = 2000 } = {}) {
    this.snap = base; this.interval = interval;
    this.listeners = []; this.timer = null; this.ws = null; this._rng = 48271;
  }
  onTick(cb) { this.listeners.push(cb); if (this.snap) cb(this.snap); }
  push(partial) { Object.assign(this.snap, partial, { time: Date.now() }); this._emit(); }
  connect(url) {
    this.stop();
    this.ws = new WebSocket(url);
    this.ws.onmessage = e => { try { this.push(JSON.parse(e.data)); } catch (err) { console.warn('DataFeed: message không hợp lệ', err); } };
    return this.ws;
  }
  start() { if (!this.timer) this.timer = setInterval(() => this._simTick(), this.interval); }
  stop() {
    if (this.timer) { clearInterval(this.timer); this.timer = null; }
    if (this.ws) { this.ws.close(); this.ws = null; }
  }
  _emit() { for (const cb of this.listeners) cb(this.snap); }
  _r() { this._rng = (this._rng * 9301 + 49297) % 233280; return this._rng / 233280 - 0.5; }
  _simTick() {
    const s = this.snap; if (!s) return;
    s.time = Date.now();
    for (const ix of s.indices) {
      ix.value = Math.max(ix.prevClose * 0.93, ix.value * (1 + this._r() * 0.0016));
      ix.series.push(ix.value); if (ix.series.length > 80) ix.series.shift();
    }
    for (const k of ['gain', 'lose', 'liq'])
      for (const q of s.movers[k]) q.price = Math.max(0.1, q.price * (1 + this._r() * 0.004));
    for (const q of [...s.world, ...s.fx]) { const d = q.value * this._r() * 0.001; q.value += d; q.change += d; }
    for (const hm of s.heatmap) hm.pct = Math.max(-6.9, Math.min(6.9, hm.pct + this._r() * 0.3));
    s.flow.push(Math.max(-0.55, Math.min(0.95, (s.flow[s.flow.length - 1] || 0) + this._r() * 0.3)));
    if (s.flow.length > 60) s.flow.shift();
    s.sentiment = Math.max(15, Math.min(92, s.sentiment + this._r() * 3));
    s.portfolio.total = Math.round(s.portfolio.total * (1 + this._r() * 0.001));
    s.portfolio.pct = Math.max(-9, Math.min(9, s.portfolio.pct + this._r() * 0.08));
    this._emit();
  }
}
