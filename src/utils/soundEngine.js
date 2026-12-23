// Mesin Audio Prosedural Web Audio API (tanpa file mp3 eksternal, 100% ringan & instan)
// Menghasilkan: suara angin gunung, hujan deras, gemuruh petir nyata, dan langkah kaki.

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.initialized = false;
    this.rainGain = null;
    this.windGain = null;
    this.masterGain = null;
    this.muted = false;
    this.lastBumpTime = 0;
    this.bgmTimer = null;
  }

  setMuted(val) {
    this.muted = Boolean(val);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.75, this.ctx.currentTime, 0.05);
    }
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = this.muted ? 0 : 0.75;
    this.masterGain.connect(this.ctx.destination);

    // Buat buffer noise 3 detik untuk angin & hujan
    const bufferSize = this.ctx.sampleRate * 3;
    const noiseBuffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      // Pink/brownish noise lembut
      data[i] = (lastOut + 0.04 * white) / 1.04;
      lastOut = data[i];
      data[i] *= 2.6;
    }

    // 1. Layer Angin Gunung (selalu berembus pelan)
    const windSrc = this.ctx.createBufferSource();
    windSrc.buffer = noiseBuffer;
    windSrc.loop = true;

    const windFilter = this.ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 1.4;

    this.windGain = this.ctx.createGain();
    this.windGain.gain.value = 0.08;

    windSrc.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.masterGain);
    windSrc.start();

    // 2. Layer Hujan Deras (fade-in saat hujan, fade-out saat cerah)
    const rainBuf = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const rData = rainBuf.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      rData[i] = (Math.random() * 2 - 1) * 0.45;
    }

    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = rainBuf;
    rainSrc.loop = true;

    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1350;
    rainFilter.Q.value = 0.65;

    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.0;

    rainSrc.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    rainSrc.start();

    this.initialized = true;
    this.startMountainMusic();

    // Otomatis hentikan semua suara & lagu saat pindah ke tab browser lain
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) {
        this.ctx.suspend();
      } else {
        this.ctx.resume();
      }
    });
  }

  // Musik latar santai bernuansa akustik petualangan gunung (petikan gitar/kalimba hangat)
  startMountainMusic() {
    if (this.bgmTimer || !this.ctx) return;

    // Progresi akor hangat pendakian gunung (C -> G -> Am -> F, skala pentatonik mayor)
    const chords = [
      [261.63, 329.63, 392.0, 523.25], // C
      [196.0, 293.66, 392.0, 493.88],  // G
      [220.0, 261.63, 329.63, 440.0],  // Am
      [174.61, 261.63, 349.23, 440.0], // F
    ];
    const melody = [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 392.0];
    let step = 0;

    const pluck = (freq, vol, dur, type = 'triangle') => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const filter = this.ctx.createBiquadFilter();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, now);
      filter.frequency.exponentialRampToValueAtTime(420, now + dur);

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + dur);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      osc.start(now);
      osc.stop(now + dur + 0.05);
    };

    this.bgmTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const chordIdx = Math.floor(step / 8) % chords.length;
      const noteInChord = step % 4;
      const freq = chords[chordIdx][noteInChord];

      // Petikan arpeggio akustik
      pluck(freq, 0.055, 1.15, 'triangle');

      // Melodi lembut tiap 2 ketukan
      if (step % 2 === 0) {
        const melFreq = melody[(step / 2) % melody.length];
        pluck(melFreq, 0.035, 0.9, 'sine');
      }
      step++;
    }, 520);
  }

  // Suara saat menabrak orang, tenda, batu, pohon, warung, atau menara
  playBump(hitTag = 'prop') {
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
    const nowMs = performance.now();
    if (nowMs - this.lastBumpTime < 340) return;
    this.lastBumpTime = nowMs;

    const now = this.ctx.currentTime;

    if (hitTag === 'npc') {
      // Suara ramah "eh/boop" saat nabrak pendaki lain
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(460, now + 0.09);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.16);
      return;
    }

    if (hitTag.includes('tent')) {
      // Suara kain tenda lembut (soft rustle/thump)
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.11);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.14);
      return;
    }

    // Suara benturan padat (batu, pohon, warung, menara)
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.12);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  setWeather(weather, timeOfDay) {
    if (!this.initialized || !this.ctx) return;
    const now = this.ctx.currentTime;
    const isRainy = weather === 'rainy';
    const isNight = timeOfDay === 'night';

    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(isRainy ? 0.24 : 0.0, now, 0.8);
    }
    if (this.windGain) {
      this.windGain.gain.setTargetAtTime(isRainy ? 0.16 : isNight ? 0.11 : 0.07, now, 0.8);
    }
  }

  // Suara Petir Nyata (crack awal + gemuruh bass menggelegar + gema panjang)
  playThunder() {
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const duration = 3.4;

    const bufSize = Math.floor(this.ctx.sampleRate * duration);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const out = buf.getChannelData(0);

    let last = 0;
    for (let i = 0; i < bufSize; i++) {
      const t = i / bufSize;
      const white = Math.random() * 2 - 1;
      last = (last + 0.06 * white) / 1.06;
      // Envelope: dentuman kuat di awal lalu bergemuruh panjang & memudar
      const crack = t < 0.08 ? Math.sin((t / 0.08) * Math.PI) * 1.4 : 0;
      const rumble = Math.pow(1 - t, 1.55) * (0.7 + 0.3 * Math.sin(t * 28));
      out[i] = (last * 3.8 * rumble) + (white * 0.45 * crack);
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const lowpass = this.ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(520, now);
    lowpass.frequency.exponentialRampToValueAtTime(95, now + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.85, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.008, now + duration);

    src.connect(lowpass);
    lowpass.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }

  // Suara langkah kaki lembut di tanah/rumput
  playFootstep() {
    if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const dur = 0.065;
    const bufSize = Math.floor(this.ctx.sampleRate * dur);
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) {
      const env = 1 - i / bufSize;
      data[i] = (Math.random() * 2 - 1) * env * 0.3;
    }

    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 480 + Math.random() * 220;

    const gain = this.ctx.createGain();
    gain.gain.value = 0.16;

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now);
  }
}

export const soundEngine = new SoundEngine();
