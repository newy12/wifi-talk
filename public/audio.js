// 소리: 파일 없이 전부 합성. 가야금 뜯는 소리(카플러스-스트롱)와 장구 장단.
const Snd = {
  ctx: null, on: true, music: true, last: {}, step: 0, next: 0, heat: 0, plucks: {},
  init() {
    if (this.ctx) { this.ctx.resume?.().catch(() => {}); return; }
    try {
      const C = this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      const lim = C.createDynamicsCompressor(); lim.connect(C.destination);
      this.fx = C.createGain(); this.fx.gain.value = this.on ? .5 : 0; this.fx.connect(lim);
      this.mu = C.createGain(); this.mu.gain.value = this.on && this.music ? .34 : 0; this.mu.connect(lim);
      const n = this.noise = C.createBuffer(1, C.sampleRate, C.sampleRate), d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.next = C.currentTime + .1;
      setInterval(() => this.tick(), 60);
    } catch { this.ctx = null; }
  },
  set(on, music) { this.on = on; this.music = music; if (this.ctx) { this.fx.gain.value = on ? .5 : 0; this.mu.gain.value = on && music ? .34 : 0; } },
  tone(f0, f1, dur, type = 'sine', vol = .3, when = 0, out = this.fx) {
    const C = this.ctx, t = C.currentTime + when, o = C.createOscillator(), g = C.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g).connect(out); o.start(t); o.stop(t + dur + .02);
  },
  hiss(freq, dur, vol = .3, q = 1, when = 0, out = this.fx) {
    const C = this.ctx, t = C.currentTime + when, s = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain();
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + dur + .02);
  },
  pluck(freq, when, vol) {
    const C = this.ctx, k = Math.round(freq);
    if (!this.plucks[k]) {
      const n = Math.floor(C.sampleRate * 1.6), b = C.createBuffer(1, n, C.sampleRate), d = b.getChannelData(0), p = Math.round(C.sampleRate / freq);
      for (let i = 0; i < p; i++) d[i] = Math.random() * 2 - 1;
      for (let i = p; i < n; i++) d[i] = .4975 * (d[i - p] + d[i - p + 1]);
      this.plucks[k] = b;
    }
    const s = C.createBufferSource(), g = C.createGain(); s.buffer = this.plucks[k]; g.gain.value = vol;
    s.playbackRate.setValueAtTime(.97, when); s.playbackRate.linearRampToValueAtTime(1, when + .07);
    s.connect(g).connect(this.mu); s.start(when);
  },
  // 굿거리풍 12박. 시간이 흐를수록(heat) 빨라지고 북이 잦아진다
  tick() {
    const C = this.ctx; if (!C || C.state !== 'running' || !this.on || !this.music) { if (C) this.next = Math.max(this.next, C.currentTime); return; }
    if (this.next < C.currentTime - .3) this.next = C.currentTime;
    const sc = [146.8, 174.6, 196, 220, 261.6, 293.7, 349.2, 392];
    while (this.next < C.currentTime + .2) {
      const i = this.step % 12, bar = Math.floor(this.step / 12), h = this.heat, w = this.next - C.currentTime;
      const mel = [[4, -1, 5, 4, -1, 3, 2, -1, -1, 3, -1, 2], [5, -1, -1, 6, 5, 4, 5, -1, 3, 4, -1, -1], [3, -1, 4, 2, -1, 1, 0, -1, -1, 1, 2, -1], [7, -1, 6, 5, -1, 6, 4, -1, 5, 3, -1, -1]][[0, 1, 0, 2, 3, 1, 0, 2][bar % 8]][i];
      if (mel >= 0 && Math.random() < .55 + h * .45) this.pluck(sc[mel], this.next, .5);
      if (i % 6 === 0) this.pluck(i ? 110 : 73.4, this.next, .55);
      if (i === 0 || (i === 6 && h > .15) || (i === 9 && h > .5)) this.tone(110, 48, .22, 'sine', .5 + h * .3, Math.max(0, w), this.mu);
      if ([3, 5, 8, 11].includes(i) && h > .08) this.hiss(1900, .05, .2 + h * .25, 2, Math.max(0, w), this.mu);
      if (h > .7 && i % 2) this.hiss(5200, .03, .16, 1, Math.max(0, w), this.mu);
      this.next += .2 - h * .055; this.step++;
    }
  },
  play(n) {
    const C = this.ctx; if (!C || !this.on || C.state !== 'running') return;
    const gap = { hit: .05, gem: .035, kill: .05, coin: .05 }[n] || .07, now = C.currentTime;
    if (now - (this.last[n] || -1) < gap) return; this.last[n] = now;
    const r = .92 + Math.random() * .16;
    switch (n) {
      case 'hit': this.hiss(900 * r, .05, .16); break;
      case 'kill': this.tone(330 * r, 90, .13, 'triangle', .13); this.hiss(1500, .06, .1); break;
      case 'gem': this.tone(880 * r, 1320 * r, .07, 'sine', .1); break;
      case 'coin': this.tone(1300, 1950, .12, 'square', .04); break;
      case 'talis': this.hiss(2600, .07, .1, 2); break;
      case 'bean': this.hiss(3600, .06, .13, 3); break;
      case 'blade': this.hiss(2200, .16, .24, .8); this.tone(900, 300, .1, 'sawtooth', .03); break;
      case 'bolt': this.hiss(700, .3, .5, .5); this.tone(150, 40, .3, 'sawtooth', .16); break;
      case 'drum': this.tone(160, 52, .3, 'sine', .5); this.hiss(1200, .05, .2); break;
      case 'fan': this.hiss(1100, .22, .16, .7); break;
      case 'tiger': this.tone(150 * r, 62, .5, 'sawtooth', .2); this.tone(96, 50, .5, 'square', .07); this.hiss(420, .4, .26, .7); break;
      case 'salt': this.hiss(5200, .13, .2, 1.500); this.tone(210, 90, .1, 'triangle', .1); break;
      case 'fire': this.hiss(500, .25, .16, .6); break;
      case 'hurt': this.tone(260, 70, .22, 'sawtooth', .2); this.hiss(400, .12, .3); break;
      case 'level': [293.7, 392, 440, 587].forEach((f, i) => this.tone(f, f, .3, 'triangle', .17, i * .07)); break;
      case 'item': [523, 698, 880].forEach((f, i) => this.tone(f, f, .16, 'triangle', .14, i * .05)); break;
      case 'chest': [220, 294, 349, 440, 587, 698].forEach((f, i) => this.tone(f, f, .4, 'triangle', .16, i * .09)); break;
      case 'evo': [147, 220, 294, 440, 587, 880].forEach((f, i) => this.tone(f, f * 1.01, .8, 'sawtooth', .06, i * .07)); this.hiss(4000, .9, .14); break;
      case 'boss': this.tone(70, 38, 1.6, 'sawtooth', .3); this.tone(74, 40, 1.6, 'sawtooth', .26); this.hiss(200, 1.1, .35); break;
      case 'boom': this.tone(120, 28, .6, 'sine', .6); this.hiss(300, .5, .6, .4); break;
      case 'dead': [440, 392, 349, 294, 220].forEach((f, i) => this.tone(f, f * .97, .5, 'triangle', .18, i * .17)); break;
      case 'tick': this.tone(700, 500, .04, 'triangle', .1); break;
      case 'crow': // 꼬끼오
        [[520, 760, .16, 0], [760, 700, .12, .2], [820, 1080, .22, .36], [1080, 620, .75, .58]].forEach(([a, b, d, w]) => { this.tone(a, b, d + .06, 'sawtooth', .16, w); this.tone(a * 2, b * 2, d + .06, 'square', .04, w); }); break;
    }
  }
};
