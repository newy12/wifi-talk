// 소리: 파일 없이 전부 합성. 가야금 뜯는 소리(카플러스-스트롱)와 장구 장단.
const Snd = {
  ctx: null, on: true, music: true, last: {}, step: 0, next: 0, heat: 0, boss: false, song: '', plucks: {},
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
  // 가야금. 줄 길이를 표본 수로 자르면 음이 조금 틀어지므로 재생 속도로 바로잡는다
  pluck(freq, when, vol) {
    const C = this.ctx, k = Math.round(freq * 10);
    if (!this.plucks[k]) {
      const n = Math.floor(C.sampleRate * 1.6), b = C.createBuffer(1, n, C.sampleRate), d = b.getChannelData(0), p = Math.round(C.sampleRate / freq);
      for (let i = 0; i < p; i++) d[i] = Math.random() * 2 - 1;
      for (let i = p; i < n; i++) d[i] = .4985 * (d[i - p] + d[i - p + 1]);
      for (let i = 0; i < 2000; i++) d[n - 1 - i] *= i / 2000;
      b.rate = freq * (p - .5) / C.sampleRate; this.plucks[k] = b;
    }
    const s = C.createBufferSource(), g = C.createGain(), r = this.plucks[k].rate; s.buffer = this.plucks[k]; g.gain.value = vol;
    s.playbackRate.setValueAtTime(r * .975, when); s.playbackRate.linearRampToValueAtTime(r, when + .05);
    s.connect(g).connect(this.mu); s.start(when);
  },
  // 부는 소리. reed: 태평소(게임), 아니면 대금(첫 화면). 길게 끄는 음은 뒤로 갈수록 떤다
  blow(freq, when, dur, vol, reed) {
    const C = this.ctx, o = C.createOscillator(), g = C.createGain(), f = C.createBiquadFilter(), v = C.createOscillator(), vg = C.createGain(), end = when + dur;
    o.type = reed ? 'sawtooth' : 'triangle'; o.frequency.setValueAtTime(freq * .965, when); o.frequency.exponentialRampToValueAtTime(freq, when + .06);
    v.frequency.value = reed ? 6.2 : 5; vg.gain.setValueAtTime(0, when); vg.gain.linearRampToValueAtTime(freq * (reed ? .011 : .008), when + Math.min(.45, dur)); v.connect(vg).connect(o.frequency);
    f.type = 'lowpass'; f.frequency.value = reed ? Math.min(4200, freq * 4) : 2600; f.Q.value = reed ? 2 : .5;
    g.gain.setValueAtTime(.0001, when); g.gain.linearRampToValueAtTime(vol, when + (reed ? .025 : .07)); g.gain.linearRampToValueAtTime(vol * .7, when + Math.max(.08, dur * .8)); g.gain.linearRampToValueAtTime(.0001, end + .07);
    o.connect(f).connect(g).connect(this.mu); o.start(when); v.start(when); o.stop(end + .1); v.stop(end + .1);
  },
  // 지금 화면에 맞는 곡을 조금씩 앞서 적어 둔다. 첫 화면과 결과 화면은 새벽 마당, 판 안에서는 요괴 사냥
  tick() {
    const C = this.ctx; if (!C || C.state !== 'running' || !this.on || !this.music) { if (C) this.next = Math.max(this.next, C.currentTime); return; }
    const song = ['title', 'end'].includes(G.state) ? 'dawn' : 'hunt';
    if (song !== this.song) { this.song = song; this.step = 0; this.next = C.currentTime + .4; }
    if (this.next < C.currentTime - .3) this.next = C.currentTime;
    while (this.next < C.currentTime + .2) { this.next += this[song](this.step, this.next); this.step++; }
  },
  // 새벽 마당: 세마치풍 3박. 가야금으로 시작해 대금과 장구가 차례로 들어온다
  dawn(step, at) {
    const D = .29, i = step % 6, bar = Math.floor(step / 6) % 32, part = bar >> 3, b = bar % 8, S = SONG.dawn, sec = S.form[part], ch = S.chord[sec][b], w = Math.max(0, at - this.ctx.currentTime);
    const n = S.mel[sec][b][i]; if (n > 0) { const len = hold(S.mel[sec], b, i, 6); if (part !== 2) this.pluck(hz(n), at, .5); if (part) this.blow(hz(n + (part === 3 ? 12 : 0)), at, len * D * .94, part === 3 ? .1 : .17); }
    this.pluck(hz([ch[0] - 12, ch[2], ch[0] + 12, ch[1] + 12, ch[2], ch[1]][i]), at, i ? .2 : .42);
    if (part === 3 && i % 2 === 0) this.pluck(hz(ch[i / 2] + 12), at + D / 2, .12);
    if (part) { if (i === 0) this.tone(105, 55, .25, 'sine', .42, w, this.mu); if (i === 3 || (i === 5 && b % 2)) this.hiss(1900, .05, .16, 2, w, this.mu); if (i === 4 && part > 1) this.tone(150, 80, .12, 'sine', .22, w, this.mu); }
    return D;
  },
  // 요괴 사냥: 휘모리풍 4박. 밤이 깊을수록(heat) 빨라지고 북이 겹친다. 두목이 나오면 북이 몰아친다
  hunt(step, at) {
    const h = this.heat, D = 60 / (134 + h * 24) / 4, i = step % 16, bar = Math.floor(step / 16) % 40, part = bar >> 3, b = bar % 8, S = SONG.hunt, sec = S.form[part], ch = S.chord[sec][b], w = Math.max(0, at - this.ctx.currentTime), last = b === 7, war = this.boss, mu = this.mu;
    const r = S.riff[sec][b % S.riff[sec].length][i]; if (r > 0) { this.pluck(hz(r), at, sec === 'B' ? .3 : .52); if (part === 1) this.pluck(hz(r + 12), at, .16); }
    if (sec === 'B' && i % 2 === 0) { const n = S.lead[b][i / 2]; if (n > 0) this.blow(hz(n), at, hold(S.lead, b, i / 2, 8) * D * 2 * .92, .12, 1); }
    if ([0, 3, 6, 8, 11, 14].includes(i)) { const f = hz(ch[0] - 12 + (i === 6 || i === 14 ? 12 : 0)); this.tone(f, f, D * 2.300, 'triangle', .5, w, mu); this.tone(f * 2, f * 2, D * 1.200, 'sawtooth', .05, w, mu); }
    if (i === 0 || i === 8 || (h > .2 && i === 6) || (h > .5 && i % 4 === 0) || (war && [3, 11, 14].includes(i))) this.tone(135, 44, .2, 'sine', i ? .6 : .75, w, mu);
    if (i === 4 || i === 12 || (h > .35 && i === 15)) { this.hiss(1700, .08, i === 15 ? .22 : .42, 1.200, w, mu); this.tone(320, 170, .06, 'triangle', .2, w, mu); }
    if (i % 2 || h > .3) this.hiss(6200, .025, i % 4 === 2 ? .15 : .07, 1, w, mu);
    if ((sec !== 'A' || war) && [2, 6, 7, 10, 14].includes(i)) { this.tone(1180, 1165, .07, 'square', .022, w, mu); this.tone(1745, 1730, .05, 'square', .014, w, mu); }      // 꽹과리
    if (last && i > 9) this.tone(190 - (i - 10) * 16, 70, .13, 'sine', .5, w, mu);                                                                               // 단락 끝의 북 몰이
    return D;
  },
  play(n) {
    const C = this.ctx; if (!C || !this.on || C.state !== 'running') return;
    const gap = { hit: .05, crit: .09, gem: .035, kill: .05, coin: .05 }[n] || .07, now = C.currentTime;
    const wait = now - (this.last[n] || -1); if (wait < gap) return; this.last[n] = now;
    if (n === 'kill' || n === 'gem') { this.run ||= {}; this.run[n] = wait < .4 ? Math.min(12, (this.run[n] || 0) + 1) : 0; }      // 잇달아 잡거나 주우면 소리가 조금씩 높아진다
    const r = .92 + Math.random() * .16;
    switch (n) {
      case 'hit': this.hiss(900 * r, .05, .16); this.tone(190 * r, 62, .07, 'triangle', .11); break;
      case 'crit': this.tone(260 * r, 62, .11, 'triangle', .2); this.hiss(1900 * r, .07, .2); this.tone(105, 38, .16, 'sine', .34); this.tone(1500 * r, 700, .05, 'square', .025); break;
      case 'kill': { const c = 1 + this.run.kill * .035; this.tone(330 * r * c, 90 * c, .13, 'triangle', .14); this.hiss(1500 * c, .07, .12); } break;
      case 'gem': { const c = 1 + this.run.gem * .045; this.tone(880 * c, 1320 * c, .07, 'sine', .1); } break;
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
      case 'item': [523, 698, 880].forEach((f, i) => this.tone(f, f, .16, 'triangle', .14, i * .05)); [2093, 2637].forEach((f, i) => this.tone(f, f, .22, 'sine', .04, .12 + i * .06)); break;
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

// ---------- 가락 ----------
// 음 이름을 적는다. '.' 은 쉼, '-' 은 앞 음을 끈다
const hz = m => 440 * 2 ** ((m - 69) / 12);
const notes = s => s.trim().split('|').map(b => b.trim().split(/\s+/).map(t => t === '.' ? 0 : t === '-' ? -1 : { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }[t[0]] + (t[1] === '#' ? 1 : t[1] === 'b' ? -1 : 0) + (+t.at(-1) + 1) * 12));
const hold = (m, b, i, n) => { let k = 1; for (let j = b * n + i + 1; j < m.length * n && m[Math.floor(j / n)][j % n] === -1; j++) k++; return k; };
const SONG = {
  dawn: {
    form: ['A', 'E', 'B', 'E'],
    chord: { A: notes('d3 f#3 a3 | d3 f#3 a3 | g2 b2 d3 | a2 e3 a3 | b2 d3 f#3 | g2 b2 d3 | a2 e3 a3 | a2 e3 a3'), E: notes('d3 f#3 a3 | d3 f#3 a3 | g2 b2 d3 | a2 e3 a3 | b2 d3 f#3 | g2 b2 d3 | a2 e3 a3 | d3 f#3 a3'), B: notes('g2 b2 d3 | d3 f#3 a3 | g2 b2 d3 | b2 d3 f#3 | g2 b2 d3 | d3 f#3 a3 | e3 g3 b3 | a2 e3 a3') },
    mel: {
      A: notes('a4 - b4 d5 - b4 | a4 - f#4 a4 - - | b4 - d5 e5 - f#5 | e5 - - - . . | f#5 - e5 d5 - b4 | d5 - b4 a4 - f#4 | e4 - f#4 a4 - b4 | a4 - - - . .'),
      E: notes('a4 - b4 d5 - b4 | a4 - f#4 a4 - - | b4 - d5 e5 - f#5 | e5 - - - . e5 | f#5 a5 f#5 e5 - d5 | b4 - d5 b4 - a4 | f#4 - a4 b4 - e5 | d5 - - - . .'),
      B: notes('d5 - - b4 - d5 | f#5 - e5 d5 - - | b4 - d5 b4 - a4 | f#4 - - - . a4 | b4 - - d5 - e5 | f#5 - a5 f#5 - e5 | e5 - d5 b4 - d5 | e5 - - - . .')
    }
  },
  hunt: {
    form: ['A', 'A', 'B', 'C', 'B'],
    chord: { A: notes('d3 f3 a3 | d3 f3 a3 | c3 e3 g3 | d3 f3 a3 | d3 f3 a3 | bb2 d3 f3 | c3 e3 g3 | d3 f3 a3'), B: notes('d3 f3 a3 | f2 a2 c3 | bb2 d3 f3 | c3 e3 g3 | f2 a2 c3 | c3 e3 g3 | bb2 d3 f3 | d3 f3 a3'), C: notes('d3 f3 a3 | d3 f3 a3 | bb2 d3 f3 | c3 e3 g3 | d3 f3 a3 | d3 f3 a3 | bb2 d3 f3 | a2 e3 a3') },
    riff: {
      A: notes('d4 . d5 . a4 . c5 d5 . a4 . g4 a4 . f4 . | g4 . a4 . f4 . d4 f4 . g4 . a4 g4 . f4 . | c4 . c5 . g4 . a4 c5 . g4 . a4 g4 . e4 . | d4 . f4 . g4 . a4 . c5 . a4 . d5 . . . | d4 . d5 . a4 . c5 d5 . a4 . g4 a4 . f4 . | f4 . d5 . bb4 . c5 d5 . f5 . d5 c5 . bb4 . | g4 . c5 . e5 . d5 c5 . g4 . a4 c5 . e5 . | d5 . a4 . c5 . d5 . f5 . d5 . . . . .'),
      B: notes('d4 . a4 . f4 . a4 . d4 . a4 . f4 . a4 . | c4 . a4 . f4 . a4 . c4 . a4 . f4 . a4 . | d4 . bb4 . f4 . bb4 . d4 . bb4 . f4 . bb4 . | c4 . g4 . e4 . g4 . c4 . g4 . e4 . g4 . | c4 . a4 . f4 . a4 . c4 . a4 . f4 . a4 . | c4 . g4 . e4 . g4 . c4 . g4 . e4 . g4 . | d4 . bb4 . f4 . bb4 . d4 . bb4 . f4 . bb4 . | d4 . a4 . f4 . a4 . d5 . . . . . . .'),
      C: notes('d5 d5 . a4 . a4 c5 . d5 . f5 . d5 . . . | d4 d4 . a4 . a4 g4 . f4 . g4 . d4 . . . | d5 d5 . bb4 . bb4 d5 . f5 . g5 . f5 . . . | e5 e5 . c5 . c5 d5 . e5 . g5 . e5 . . . | d5 d5 . a4 . a4 c5 . d5 . f5 . g5 . f5 . | d4 d4 . a4 . a4 g4 . f4 . g4 . a4 . c5 . | d5 . f5 . d5 . bb4 . d5 . f5 . g5 . f5 . | e5 . a4 . e5 . g5 . a5 . . . . . . .')
    },
    lead: notes('d5 - - f5 - - g5 - | a5 - - g5 f5 - c5 - | d5 - - c5 - - d5 f5 | g5 - - e5 g5 - - - | a5 - - c6 - - a5 - | g5 - e5 g5 a5 - g5 - | f5 - d5 - f5 g5 f5 d5 | d5 - - - - - . .')
  }
};
