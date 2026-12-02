// 静山寺 · 声音：全部用 Web Audio 合成，不需要音频文件。
// 浏览器要求用户点过一次才能出声，所以 init() 只在点击时调用。

// 鸟叫、风吹树叶、风铃让位（#382「和讲堂开示、钟声、静坐互不干扰」）：静坐时、讲堂录播正在放、钟声还在响，都不出这几种声音；风声、夜里的虫鸣照旧。
export const BELL_HUSH_MS = 10_000; // 大钟的余音约十秒
export function hushed({ sitting, lecture, now, bellUntil }) { return !!(sitting || lecture || now < bellUntil); }

export const Sound = {
  ctx: null, master: null, dry: null, wet: null, noiseBuf: null, on: true, night: 0, day: 0, near: 0, bells: 0, sitting: false, lecture: false, bellUntil: 0, ambientTimer: 0, // near：离最近的鸟多近（0..1，#382；画面每秒更新）

  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const ctx = this.ctx = new C();
    this.master = ctx.createGain(); this.master.gain.value = this.on ? 0.9 : 0; this.master.connect(ctx.destination);
    this.dry = ctx.createGain(); this.dry.gain.value = 0.85; this.dry.connect(this.master);
    const conv = ctx.createConvolver(), len = ctx.sampleRate * 3.2, ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
    conv.buffer = ir; this.wet = ctx.createGain(); this.wet.gain.value = 0.32; this.wet.connect(conv); conv.connect(this.master);
    const nb = this.noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), nd = nb.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    this.ambient();
  },
  setOn(on) { this.on = on; if (this.master) this.master.gain.setTargetAtTime(on ? 0.9 : 0, this.ctx.currentTime, 0.2); },
  suspend() { if (this.ctx && this.ctx.state === 'running') this.ctx.suspend(); },
  resume() { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); },

  out(n, wet = 0.5) { n.connect(this.dry); const s = this.ctx.createGain(); s.gain.value = wet; n.connect(s); s.connect(this.wet); },
  tone(f, a, dur, when = 0, type = 'sine', atk = 0.004, wet = 0.5) {
    const c = this.ctx, t = c.currentTime + when, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, a), t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); this.out(g, wet); o.start(t); o.stop(t + dur + 0.05);
    return o;
  },
  noise(dur, type, f, q, a, when = 0, atk = 0.003, wet = 0.4) {
    const c = this.ctx, t = c.currentTime + when, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noiseBuf; fl.type = type; fl.frequency.value = f; fl.Q.value = q;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + atk); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); this.out(g, wet); s.start(t, Math.random()); s.stop(t + dur + 0.05);
  },

  bell(v = 1) {
    this.bellUntil = performance.now() + BELL_HUSH_MS;
    if (!this.ctx) return;
    for (const [f, a, d] of [[88, 1, 11], [176.6, 0.55, 8], [212, 0.4, 7], [264, 0.32, 6], [349, 0.2, 4.5], [438, 0.14, 3.5], [529, 0.1, 2.6], [705, 0.05, 1.8]]) {
      this.tone(f, a * 0.22 * v, d, 0, 'sine', 0.006, 0.6); this.tone(f * 1.0035, a * 0.12 * v, d * 0.9, 0, 'sine', 0.006, 0.6);
    }
    this.noise(0.18, 'lowpass', 700, 0.7, 0.25 * v, 0, 0.002, 0.3);
  },
  qing(v = 1) { // 回传这一声的几个音：中断礼拜时停得下来
    if (!this.ctx) return [];
    return [[528, 1, 4.5], [1412, 0.42, 3.2], [2692, 0.16, 2], [531, 0.5, 4]].map(([f, a, d]) => this.tone(f, a * 0.09 * v, d, 0, 'sine', 0.003, 0.6));
  },
  // 三拜的磬声（#246）：每拜开始后 0.6 秒敲一声。elapsed：礼拜已经进行了多久（重连、后进来时不重播已敲的）。
  // bowMs、bows 由调用的人照规则表（shared/rules.js 的 WORSHIP_BOW_MS、WORSHIP_BOWS）给。回传停止函数：中断礼拜时清掉余下的、停下正在响的
  worship(elapsed, bowMs, bows) {
    const timers = [], notes = [], t0 = performance.now() - elapsed;
    for (let i = 0; i < bows; i++) {
      const at = i * bowMs + 600;
      if (at < elapsed) continue;
      timers.push(setTimeout(() => {
        if (this.ctx?.state === 'running' && performance.now() - t0 < (i + 1) * bowMs) notes.push(...this.qing(0.8));
      }, at - elapsed));
    }
    return () => {
      for (const id of timers) clearTimeout(id);
      for (const n of notes) { try { n.stop(); } catch {} }
      timers.length = notes.length = 0;
    };
  },
  strike() { if (!this.ctx) return; this.noise(0.35, 'highpass', 2200, 0.7, 0.06, 0, 0.02, 0.2); this.noise(0.9, 'lowpass', 500, 0.5, 0.05, 0.15, 0.2, 0.3); },
  chime() { if (!this.ctx) return; this.tone(1318, 0.05, 2.8, 0, 'sine', 0.004, 0.7); this.tone(1976, 0.03, 2.2, 0.06, 'sine', 0.004, 0.7); this.tone(2637, 0.015, 1.6, 0.12, 'sine', 0.004, 0.7); },
  soft() { if (!this.ctx) return; this.tone(660, 0.03, 1.6, 0, 'sine', 0.01, 0.7); this.tone(990, 0.015, 1.2, 0.05, 'sine', 0.01, 0.7); },

  // 环境音：风声一直在；夜里有虫鸣，白天偶尔有鸟叫
  ambient() {
    const c = this.ctx, len = c.sampleRate * 6, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    let last = 0; for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    const s = c.createBufferSource(); s.buffer = b; s.loop = true;
    const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const wg = c.createGain(); wg.gain.value = 0.06;
    const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 0.055; lg.gain.value = 0.035; lfo.connect(lg); lg.connect(wg.gain); lfo.start();
    s.connect(lp); lp.connect(wg); wg.connect(this.master); s.start();
    this.ambientTimer = setInterval(() => {
      if (!this.on || document.hidden || this.ctx.state !== 'running') return;
      if (this.night > 0.3 && Math.random() < 0.35 * this.night) { const f = 4100 + Math.random() * 500, n = 3 + ((Math.random() * 3) | 0); for (let i = 0; i < n; i++) this.tone(f, 0.008 * this.night, 0.03, i * 0.055, 'sine', 0.004, 0.2); }
      if (hushed({ sitting: this.sitting, lecture: this.lecture, now: performance.now(), bellUntil: this.bellUntil })) return;
      // 鸟叫（#382）：靠近树上、塔上的鸟才听得见，越近越常叫、越大声；不在全寺一直放
      if (this.day > 0.3 && this.near > 0 && Math.random() < 0.14 * this.day * this.near) this.bird(this.near);
      if (this.near > 0.5 && Math.random() < 0.02 * this.near) this.noise(1.6, 'bandpass', 900, 0.6, 0.012 * this.near, 0, 0.5, 0.6); // 风吹树叶，轻轻的
      if (this.bells > 0 && Math.random() < 0.035 * this.bells) this.windBells(this.bells); // 风铃（#382）：佛塔、亭子旁边才听得见，平均十几秒一阵
    }, 400);
  },
  // 风铃：五声音阶里随机两到四个音，轻、长、多一点殿堂的回音；越近越大声
  windBells(v = 1) {
    if (!this.ctx) return;
    const notes = [1568, 1760, 2093, 2349, 2637], n = 2 + ((Math.random() * 3) | 0);
    let when = 0;
    for (let i = 0; i < n; i++) {
      const f = notes[(Math.random() * notes.length) | 0];
      this.tone(f, 0.012 * v, 2.4 + Math.random(), when, 'sine', 0.003, 0.7); this.tone(f * 2.76, 0.003 * v, 1.2, when, 'sine', 0.003, 0.7); // 小铃的泛音
      when += 0.18 + Math.random() * 0.4;
    }
  },
  bird(v = 1) {
    const c = this.ctx, n = 2 + ((Math.random() * 3) | 0), base = 2400 + Math.random() * 1400;
    for (let i = 0; i < n; i++) {
      const t = c.currentTime + i * (0.12 + Math.random() * 0.06), o = c.createOscillator(), g = c.createGain();
      o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * 1.35, t + 0.05); o.frequency.exponentialRampToValueAtTime(base * 0.95, t + 0.1);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.012 * this.day * v), t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      o.connect(g); this.out(g, 0.5); o.start(t); o.stop(t + 0.15);
    }
  },
};
