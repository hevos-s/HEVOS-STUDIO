// ============================================================================
// pianoEngine.js — Động cơ Piano Cơ Thu Thật (Single Tone.Sampler từ ./assets/samples/piano/)
// Tuyệt đối KHÔNG dùng fallback PolySynth điện tử; dùng chung 1 singleton cho toàn bộ web.
// Bảo toàn Headroom phòng thu (Sampler -11 dB -> Felt EQ -> LPF -> Limiter -2.5 dBFS)
// ============================================================================

export const PIANO_SAMPLE_BASE_URL = './assets/samples/piano/';

export const PIANO_SAMPLE_URLS = {
  A1: 'A1.mp3',
  C2: 'C2.mp3',
  'D#2': 'Ds2.mp3',
  'F#2': 'Fs2.mp3',
  A2: 'A2.mp3',
  C3: 'C3.mp3',
  'D#3': 'Ds3.mp3',
  'F#3': 'Fs3.mp3',
  A3: 'A3.mp3',
  C4: 'C4.mp3',
  'D#4': 'Ds4.mp3',
  'F#4': 'Fs4.mp3',
  A4: 'A4.mp3',
  C5: 'C5.mp3',
  'D#5': 'Ds5.mp3',
  'F#5': 'Fs5.mp3',
  A5: 'A5.mp3',
  C6: 'C6.mp3',
  'D#6': 'Ds6.mp3',
  'F#6': 'Fs6.mp3',
  C7: 'C7.mp3',
};

export const PIANO_SAMPLE_MIDI_MAP = {
  A1: 33,
  C2: 36,
  'D#2': 39,
  'F#2': 42,
  A2: 45,
  C3: 48,
  'D#3': 51,
  'F#3': 54,
  A3: 57,
  C4: 60,
  'D#4': 63,
  'F#4': 66,
  A4: 69,
  C5: 72,
  'D#5': 75,
  'F#5': 78,
  A5: 81,
  C6: 84,
  'D#6': 87,
  'F#6': 90,
  C7: 96,
};

const EXPECTED_SAMPLE_COUNT = Object.keys(PIANO_SAMPLE_URLS).length; // 21 mẫu
const NOTE_NAMES_SHARP = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

function clampMidi(midi) {
  return Math.max(21, Math.min(108, Math.round(Number(midi) || 60)));
}

function midiToToneNoteName(midi) {
  const m = clampMidi(midi);
  const pc = ((m % 12) + 12) % 12;
  const oct = Math.floor(m / 12) - 1;
  return `${NOTE_NAMES_SHARP[pc]}${oct}`;
}

function midiToHzWithCents(midi, detuneCents = 0) {
  return 440 * Math.pow(2, (midi + detuneCents / 100 - 69) / 12);
}

// Hash tất định tạo độ lệch cao độ siêu nhỏ (±cents) ổn định cho từng phím khi kéo Condition -> Worn
function deterministicKeyHash(midi) {
  const x = Math.sin(midi * 12.9898 + 78.233) * 43758.5453;
  return (x - Math.floor(x)) * 2 - 1; // [-1, +1]
}

const MAX_TRAINER_VOICES = 24;
const MAX_STUDIO_VOICES = 28;

export class PianoEngine {
  constructor() {
    this.Tone = null;
    this.trainerDest = null;
    this.studioDest = null;

    this.statusState = 'idle'; // 'idle' | 'loading' | 'ready' | 'error'
    this.lastError = null;
    this._statusListeners = new Set();
    this.trimStats = {
      trimmedCount: 0,
      sampleCount: EXPECTED_SAMPLE_COUNT,
      avgTrimmedMs: 0,
      maxTrimmedMs: 0,
      minTrimmedMs: 0,
    };

    // Singleton Tone.Sampler + 1 chuỗi xử lý âm sắc chung định tuyến 2 ngõ ra
    this.sampler = null;
    this.chain = null;
    this.trainerSendGain = null;
    this.studioSendGain = null;
    this.activeRoute = 'trainer'; // 'trainer' | 'studio'
    this.studioMode = 'u4_felt';
    this._loadPromise = null;

    // Trạng thái 3 thông số & 4 bàn đạp cho Phòng Đàn 88 phím
    this.params = {
      dynamics: 55, // 0..100
      reverb: 28,   // ~28% mặc định cho tiếng vang ấm U4 Felt I
      condition: 20, // 0 (Mint) .. 100 (Worn)
    };
    this.pedalState = {
      soft: false,
      felt: true, // Mặc định bật thanh nỉ U4 Felt I
      sustain: false,
    };

    // Theo dõi giọng đang phát chống treo nốt & quá tải polyphony
    this._activeTrainerVoices = []; // [{ midi, pitchArg, pressedAt }]
    this._activeTrainerByMidi = new Map();
    this._activeStudioVoices = []; // [{ midi, pitchArg, releaseAt }]
    this._isMidiHeldCheck = null;
    this._lastTrainerTime = 0;
    this._lastStudioTime = 0;
    this._lastNoiseTime = 0;
  }

  isLoaded() {
    return Boolean(this.sampler && this.sampler.loaded === true && this.statusState === 'ready');
  }

  getLoadedSampleCount() {
    if (!this.sampler || !this.sampler._buffers) return 0;
    let count = 0;
    Object.values(PIANO_SAMPLE_MIDI_MAP).forEach((midi) => {
      try {
        if (this.sampler._buffers.has(midi)) {
          const tb = this.sampler._buffers.get(midi);
          const raw = tb && typeof tb.get === 'function' ? tb.get() : tb;
          if (raw) count += 1;
        }
      } catch (_) {}
    });
    return count;
  }

  getDecodedSampleList() {
    if (!this.sampler || !this.sampler._buffers) return [];
    const list = [];
    Object.entries(PIANO_SAMPLE_MIDI_MAP).forEach(([noteKey, midi]) => {
      try {
        if (this.sampler._buffers.has(midi)) {
          const tb = this.sampler._buffers.get(midi);
          const raw = tb && typeof tb.get === 'function' ? tb.get() : tb;
          if (raw && typeof raw.getChannelData === 'function') {
            list.push({ midi, noteKey, buffer: raw });
          }
        }
      } catch (_) {}
    });
    return list.sort((a, b) => a.midi - b.midi);
  }

  getStatus() {
    if (this.isLoaded()) {
      const count = this.getLoadedSampleCount() || EXPECTED_SAMPLE_COUNT;
      return {
        state: 'ready',
        loaded: true,
        count,
        modeLabel: this.pedalState.felt ? 'U4 Felt I · 1850Hz' : 'Grand Piano Cơ · 5200Hz',
        label: `Sampler Đàn Cơ: Sẵn sàng (${count} mẫu)`,
      };
    }
    if (this.statusState === 'error') {
      return {
        state: 'error',
        loaded: false,
        count: 0,
        error: this.lastError || 'Không thể nạp bộ mẫu Piano cơ',
        modeLabel: 'Lỗi nạp mẫu',
        label: `Lỗi nạp Sampler Đàn Cơ${this.lastError ? `: ${this.lastError}` : ''}`,
      };
    }
    if (this.statusState === 'loading') {
      return {
        state: 'loading',
        loaded: false,
        count: 0,
        modeLabel: this.pedalState.felt ? 'U4 Felt I' : 'Grand Piano Cơ',
        label: 'Đang nạp Sampler Đàn Cơ...',
      };
    }
    return {
      state: 'idle',
      loaded: false,
      count: 0,
      modeLabel: this.pedalState.felt ? 'U4 Felt I' : 'Grand Piano Cơ',
      label: 'Đang chuẩn bị Sampler Đàn Cơ...',
    };
  }

  subscribeStatus(cb) {
    if (typeof cb !== 'function') return () => {};
    this._statusListeners.add(cb);
    try {
      cb(this.getStatus());
    } catch (_) {}
    return () => {
      this._statusListeners.delete(cb);
    };
  }

  _notifyStatus() {
    const snap = this.getStatus();
    this._statusListeners.forEach((cb) => {
      try {
        cb(snap);
      } catch (_) {}
    });
  }

  _disposeChainAndSampler() {
    if (this.sampler) {
      try { this.sampler.releaseAll(); } catch (_) {}
      try { this.sampler.disconnect(); } catch (_) {}
      try { this.sampler.dispose(); } catch (_) {}
      this.sampler = null;
    }
    if (this.chain) {
      Object.values(this.chain).forEach((node) => {
        if (node && typeof node.dispose === 'function') {
          try { node.disconnect(); } catch (_) {}
          try { node.dispose(); } catch (_) {}
        }
      });
      this.chain = null;
    }
    if (this.trainerSendGain) {
      try { this.trainerSendGain.disconnect(); } catch (_) {}
      try { this.trainerSendGain.dispose(); } catch (_) {}
      this.trainerSendGain = null;
    }
    if (this.studioSendGain) {
      try { this.studioSendGain.disconnect(); } catch (_) {}
      try { this.studioSendGain.dispose(); } catch (_) {}
      this.studioSendGain = null;
    }
    this._activeTrainerVoices = [];
    this._activeTrainerByMidi.clear();
    this._activeStudioVoices = [];
  }

  init(Tone, { trainerDest = null, studioDest = null } = {}) {
    if (!Tone) return;
    this.Tone = Tone;

    const targetCtx =
      (trainerDest && trainerDest.context) ||
      (studioDest && studioDest.context) ||
      (typeof Tone.getContext === 'function' ? Tone.getContext() : Tone.context);
    const currentCtx = this.trainerSendGain && this.trainerSendGain.context;

    // Nếu AudioContext đã chuyển (vd: Desktop playback Context mới) -> chuyển toàn bộ chuỗi & AudioBuffer sang Context mới
    if (currentCtx && targetCtx && currentCtx !== targetCtx) {
      const cachedBuffers = this.getDecodedSampleList();
      this._disposeChainAndSampler();
      this.trainerDest = trainerDest;
      this.studioDest = studioDest;
      this._buildSharedChain();
      if (cachedBuffers.length === EXPECTED_SAMPLE_COUNT) {
        const urlsMap = {};
        cachedBuffers.forEach((item) => {
          urlsMap[item.noteKey] = item.buffer;
        });
        this.sampler = new Tone.Sampler({
          urls: urlsMap,
          release: 0.28,
          attack: 0.005,
          volume: -11,
        });
        if (this.chain?.feltEq) {
          this.sampler.connect(this.chain.feltEq);
        }
        this.statusState = 'ready';
        this.lastError = null;
        this._notifyStatus();
      } else {
        this._loadPromise = null;
        this.statusState = 'idle';
      }
      return;
    }

    if (trainerDest) {
      this.trainerDest = trainerDest;
      if (this.trainerSendGain) {
        try {
          this.trainerSendGain.disconnect();
        } catch (_) {}
        this.trainerSendGain.connect(this.trainerDest);
      }
    }
    if (studioDest) {
      this.studioDest = studioDest;
      if (this.studioSendGain) {
        try {
          this.studioSendGain.disconnect();
        } catch (_) {}
        this.studioSendGain.connect(this.studioDest);
      }
    }

    if (!this.chain) {
      this._buildSharedChain();
    }
  }

  _now() {
    const Tone = this.Tone || (typeof window !== 'undefined' ? window.Tone : null);
    if (!Tone) return 0;
    const ctx = typeof Tone.getContext === 'function' ? Tone.getContext() : Tone.context;
    return ctx && typeof ctx.now === 'function' ? ctx.now() : typeof Tone.now === 'function' ? Tone.now() : 0;
  }

  _immediate() {
    const Tone = this.Tone || (typeof window !== 'undefined' ? window.Tone : null);
    if (Tone && typeof Tone.immediate === 'function') {
      return Tone.immediate();
    }
    const ctx = Tone && typeof Tone.getContext === 'function' ? Tone.getContext() : Tone?.context;
    const raw = (ctx && ctx.rawContext) || ctx;
    return raw && typeof raw.currentTime === 'number' ? raw.currentTime : this._now();
  }

  _safeTime(requested, bucket = 'trainer') {
    const base = Number.isFinite(requested) ? requested : this._immediate();
    if (bucket === 'studio') {
      const next = Math.max(base, this._lastStudioTime + 0.0008);
      this._lastStudioTime = next;
      return next;
    }
    // Cho phép bắn tức thì cùng timestamp ở chế độ live (Tone.Sampler tạo BufferSource riêng mỗi nốt)
    return base;
  }

  _buildSharedChain() {
    const Tone = this.Tone;
    if (!Tone || this.chain) return;

    const feltEq = new Tone.EQ3({
      lowFrequency: 250,
      highFrequency: 3500,
      low: this.pedalState.felt ? 3.0 : 0.3,
      mid: 0,
      high: this.pedalState.felt ? -3.0 : 0,
    });

    const warmFilter = new Tone.Filter({
      type: 'lowpass',
      frequency: this.pedalState.felt ? 1850 : 5200,
      rolloff: -12,
      Q: 0.7,
    });

    const dryGain = new Tone.Gain(0.88);
    const reverbHpf = new Tone.Filter({ type: 'highpass', frequency: 220, rolloff: -12 });
    const reverb = new Tone.Freeverb({
      roomSize: 0.68,
      dampening: 2400,
      wet: 1.0,
    });
    const reverbGain = new Tone.Gain(this._computeReverbGain());
    const outGain = new Tone.Gain(1.0);

    // 2 ngõ ra độc lập từ chung 1 Tone.Sampler singleton
    this.trainerSendGain = new Tone.Gain(this.activeRoute === 'trainer' ? 1 : 0);
    this.studioSendGain = new Tone.Gain(this.activeRoute === 'studio' ? 1 : 0);

    if (this.trainerDest) this.trainerSendGain.connect(this.trainerDest);
    if (this.studioDest) this.studioSendGain.connect(this.studioDest);

    feltEq.connect(warmFilter);
    warmFilter.connect(dryGain);
    warmFilter.connect(reverbHpf);
    dryGain.connect(outGain);
    reverbHpf.connect(reverb);
    reverb.connect(reverbGain);
    reverbGain.connect(outGain);

    outGain.connect(this.trainerSendGain);
    outGain.connect(this.studioSendGain);

    // Tiếng cơ học búa nỉ (420 Hz) & tiếng nhả damper (320 Hz) — chỉ kích hoạt ở mức rất tinh tế
    const keyNoiseFilter = new Tone.Filter({ type: 'bandpass', frequency: 420, Q: 1.8 });
    const keyNoiseGain = new Tone.Gain(0.032);
    const keyNoiseSynth = new Tone.NoiseSynth({
      noise: { type: 'brown' },
      envelope: { attack: 0.003, decay: 0.03, sustain: 0, release: 0.012 },
      volume: -6,
    });
    keyNoiseSynth.connect(keyNoiseFilter);
    keyNoiseFilter.connect(keyNoiseGain);
    keyNoiseGain.connect(outGain);

    const damperNoiseFilter = new Tone.Filter({ type: 'bandpass', frequency: 320, Q: 1.4 });
    const damperNoiseGain = new Tone.Gain(0.02);
    const damperNoiseSynth = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.006, decay: 0.045, sustain: 0, release: 0.02 },
      volume: -8,
    });
    damperNoiseSynth.connect(damperNoiseFilter);
    damperNoiseFilter.connect(damperNoiseGain);
    damperNoiseGain.connect(outGain);

    this.chain = {
      feltEq,
      warmFilter,
      dryGain,
      reverbHpf,
      reverb,
      reverbGain,
      outGain,
      keyNoiseFilter,
      keyNoiseGain,
      keyNoiseSynth,
      damperNoiseGain,
      damperNoiseSynth,
    };

    if (this.sampler) {
      try {
        this.sampler.disconnect();
      } catch (_) {}
      this.sampler.connect(this.chain.feltEq);
    }

    this._applyToneForRoute();
  }

  setRouting(route = 'trainer') {
    const next = route === 'studio' ? 'studio' : 'trainer';
    if (this.activeRoute !== next) {
      this.activeRoute = next;
      if (this.trainerSendGain) {
        this.trainerSendGain.gain.value = next === 'trainer' ? 1 : 0;
      }
      if (this.studioSendGain) {
        this.studioSendGain.gain.value = next === 'studio' ? 1 : 0;
      }
    }
    this._applyToneForRoute();
  }

  _trimSamplerLeadingSilence(threshold = 0.0015) {
    if (!this.sampler || !this.sampler._buffers) return;
    const Tone = this.Tone || (typeof window !== 'undefined' ? window.Tone : null);
    const ctx = Tone && typeof Tone.getContext === 'function' ? Tone.getContext() : Tone?.context;
    const rawCtx = (ctx && ctx.rawContext) || ctx;

    let trimmedCount = 0;
    let totalTrimMs = 0;
    let maxTrimMs = 0;
    let minTrimMs = Infinity;

    Object.values(PIANO_SAMPLE_MIDI_MAP).forEach((midi) => {
      try {
        if (!this.sampler._buffers.has(midi)) return;
        const tb = this.sampler._buffers.get(midi);
        const buf = tb && typeof tb.get === 'function' ? tb.get() : null;
        if (!buf || typeof buf.getChannelData !== 'function' || buf.length < 1024) return;

        const nCh = Math.max(1, buf.numberOfChannels || 1);
        const sr = buf.sampleRate || 44100;
        let firstIdx = buf.length;

        for (let ch = 0; ch < nCh; ch++) {
          const data = buf.getChannelData(ch);
          for (let i = 0; i < firstIdx; i++) {
            if (Math.abs(data[i]) > threshold) {
              firstIdx = i;
              break;
            }
          }
        }

        if (firstIdx >= buf.length) return;
        // Giữ tối đa ~0.25ms chuyển tiếp mượt chống click, cắt toàn bộ khoảng lặng đệm MP3 đầu file
        const padSamples = 10;
        const startSample = Math.max(0, firstIdx - padSamples);
        const trimMs = (startSample / sr) * 1000;
        if (startSample <= 12 || buf.length - startSample < 512) {
          minTrimMs = Math.min(minTrimMs, trimMs);
          return;
        }

        const newLen = buf.length - startSample;
        const outBuf =
          typeof AudioBuffer === 'function'
            ? new AudioBuffer({ numberOfChannels: nCh, length: newLen, sampleRate: sr })
            : rawCtx && typeof rawCtx.createBuffer === 'function'
              ? rawCtx.createBuffer(nCh, newLen, sr)
              : null;
        if (!outBuf) return;

        const fadeSamples = Math.min(10, newLen);
        for (let ch = 0; ch < nCh; ch++) {
          const src = buf.getChannelData(ch);
          const dst = outBuf.getChannelData(ch);
          dst.set(src.subarray(startSample));
          for (let f = 0; f < fadeSamples; f++) {
            dst[f] *= f / fadeSamples;
          }
        }

        if (typeof tb.set === 'function') {
          tb.set(outBuf);
          trimmedCount += 1;
          totalTrimMs += trimMs;
          maxTrimMs = Math.max(maxTrimMs, trimMs);
          minTrimMs = Math.min(minTrimMs, trimMs);
        }
      } catch (_) {}
    });

    this.trimStats = {
      trimmedCount,
      sampleCount: EXPECTED_SAMPLE_COUNT,
      avgTrimmedMs: trimmedCount > 0 ? Number((totalTrimMs / trimmedCount).toFixed(1)) : 0,
      maxTrimmedMs: Number(maxTrimMs.toFixed(1)),
      minTrimmedMs: Number.isFinite(minTrimMs) ? Number(minTrimMs.toFixed(1)) : 0,
    };
  }

  getTrimStats() {
    return { ...this.trimStats };
  }

  preload() {
    const Tone = this.Tone || (typeof window !== 'undefined' ? window.Tone : null);
    if (!Tone) {
      this.statusState = 'error';
      this.lastError = 'Tone.js chưa sẵn sàng';
      this._notifyStatus();
      return Promise.resolve(false);
    }
    this.Tone = Tone;
    if (!this.chain) {
      this._buildSharedChain();
    }

    if (this.isLoaded()) {
      return Promise.resolve(true);
    }

    if (this._loadPromise) return this._loadPromise;

    this.statusState = 'loading';
    this.lastError = null;
    this._notifyStatus();

    this._loadPromise = new Promise((resolve) => {
      let settled = false;
      const failLoad = (err) => {
        if (settled) return;
        settled = true;
        this.lastError = err ? String(err.message || err) : 'Không tải được file mẫu';
        this.statusState = 'error';
        this._loadPromise = null; // Cho phép bấm thử tải lại nếu người dùng khôi phục mạng/file
        console.error('[HEVOS PianoEngine] Lỗi nạp Tone.Sampler cục bộ:', err);
        this._notifyStatus();
        resolve(false);
      };

      const finishReady = () => {
        if (settled) return;
        if (!this.sampler || !this.sampler.loaded) {
          failLoad(new Error('Sampler báo onload nhưng loaded=false'));
          return;
        }
        settled = true;
        this._trimSamplerLeadingSilence(0.0015);
        this.statusState = 'ready';
        this.lastError = null;
        this._notifyStatus();
        resolve(true);
      };

      try {
        this.sampler = new Tone.Sampler({
          urls: PIANO_SAMPLE_URLS,
          baseUrl: PIANO_SAMPLE_BASE_URL,
          release: 0.28,
          attack: 0.005,
          volume: -11,
          onload: () => finishReady(),
          onerror: (err) => failLoad(err),
        });
        if (this.chain && this.chain.feltEq) {
          this.sampler.connect(this.chain.feltEq);
        }
        if (this.sampler.loaded) {
          finishReady();
        }

        // Timeout dự phòng 15s (cục bộ thường < 200ms)
        setTimeout(() => {
          if (!settled && this.statusState === 'loading') {
            failLoad(new Error('Hết thời gian nạp mẫu ./assets/samples/piano/'));
          }
        }, 15000);
      } catch (err) {
        failLoad(err);
      }
    });

    return this._loadPromise;
  }

  _computeReverbGain() {
    const revNorm = Math.max(0, Math.min(1, Number(this.params.reverb) / 100));
    const sustainBonus = this.pedalState.sustain ? 0.05 : 0;
    return Math.min(0.42, revNorm * 0.36 + sustainBonus);
  }

  _applyToneForRoute() {
    const chain = this.chain;
    if (!chain || !this.Tone) return;

    if (this.activeRoute === 'studio') {
      const isFelt = this.studioMode !== 'grand_sampled';
      const targetCutoff = isFelt ? 1850 : 5200;
      const targetRev = isFelt ? 0.11 : 0.09;
      try {
        chain.warmFilter.frequency.rampTo(targetCutoff, 0.025);
        chain.feltEq.low.rampTo(isFelt ? 3.0 : 0.3, 0.025);
        chain.feltEq.high.rampTo(isFelt ? -3.0 : 0, 0.025);
        chain.reverbGain.gain.rampTo(targetRev, 0.025);
      } catch (_) {
        chain.warmFilter.frequency.value = targetCutoff;
        chain.feltEq.low.value = isFelt ? 3.0 : 0.3;
        chain.feltEq.high.value = isFelt ? -3.0 : 0;
        chain.reverbGain.gain.value = targetRev;
      }
      return;
    }

    const isFelt = Boolean(this.pedalState.felt);
    const isSoft = Boolean(this.pedalState.soft);
    const condNorm = Math.max(0, Math.min(1, Number(this.params.condition) / 100));

    // Tương phản rõ rệt: Felt ON = 1850 Hz (+3dB @ 250Hz) vs Felt OFF = 5200 Hz
    const feltBase = 1850 - condNorm * 140; // ~1822 Hz ở default condition=20
    const baseCutoff = isFelt ? feltBase : 5200;
    const targetCutoff = Math.max(1150, isSoft ? baseCutoff - 400 : baseCutoff);
    const targetRev = this._computeReverbGain();

    try {
      chain.warmFilter.frequency.rampTo(targetCutoff, 0.025);
      chain.feltEq.low.rampTo(isFelt ? 3.0 : 0.3, 0.025);
      chain.feltEq.high.rampTo(isFelt ? -3.0 : 0, 0.025);
      chain.reverbGain.gain.rampTo(targetRev, 0.03);
      const noiseLevel = (isFelt ? 0.032 : 0.012) * (0.75 + condNorm * 0.9);
      chain.keyNoiseGain.gain.rampTo(noiseLevel, 0.03);
    } catch (_) {
      chain.warmFilter.frequency.value = targetCutoff;
      chain.feltEq.low.value = isFelt ? 3.0 : 0.3;
      chain.feltEq.high.value = isFelt ? -3.0 : 0;
      chain.reverbGain.gain.value = targetRev;
    }
  }

  getParams() {
    return { ...this.params };
  }

  setParams(partial = {}) {
    if (partial.dynamics !== undefined && Number.isFinite(Number(partial.dynamics))) {
      this.params.dynamics = Math.max(0, Math.min(100, Math.round(Number(partial.dynamics))));
    }
    if (partial.reverb !== undefined && Number.isFinite(Number(partial.reverb))) {
      this.params.reverb = Math.max(0, Math.min(100, Math.round(Number(partial.reverb))));
    }
    if (partial.condition !== undefined && Number.isFinite(Number(partial.condition))) {
      this.params.condition = Math.max(0, Math.min(100, Math.round(Number(partial.condition))));
    }
    if (this.activeRoute === 'trainer') {
      this._applyToneForRoute();
    }
  }

  getPedalState() {
    return { ...this.pedalState };
  }

  setPedalState(partial = {}) {
    const prevFelt = this.pedalState.felt;
    if (partial.soft !== undefined) this.pedalState.soft = Boolean(partial.soft);
    if (partial.felt !== undefined) this.pedalState.felt = Boolean(partial.felt);
    if (partial.sustain !== undefined) this.pedalState.sustain = Boolean(partial.sustain);
    if (this.activeRoute === 'trainer') {
      this._applyToneForRoute();
    }
    if (prevFelt !== this.pedalState.felt) {
      this._notifyStatus();
    }
  }

  setFeltMode(enabled) {
    this.setPedalState({ felt: Boolean(enabled) });
  }

  _shapeVelocity(rawVel, forTrainer = true) {
    const v = Math.max(0.05, Math.min(0.95, Number(rawVel) || 0.78));
    const dynNorm = forTrainer ? Math.max(0, Math.min(1, this.params.dynamics / 100)) : 0.52;
    const gamma = 0.55 + dynNorm * 1.1;
    let shaped = Math.pow(v, gamma);
    if (forTrainer && this.pedalState.soft) {
      shaped *= 0.7; // Soft / Una Corda giảm lực ~30%
    }
    return Math.max(0.05, Math.min(0.92, shaped));
  }

  _computePitchArg(midi, applyCondition = true) {
    const m = clampMidi(midi);
    const condNorm = applyCondition ? Math.max(0, Math.min(1, this.params.condition / 100)) : 0;
    if (condNorm <= 0.01) {
      return { pitchArg: midiToToneNoteName(m), detuneCents: 0 };
    }
    const detuneCents = deterministicKeyHash(m) * (condNorm * 6.5);
    if (Math.abs(detuneCents) < 0.15) {
      return { pitchArg: midiToToneNoteName(m), detuneCents: 0 };
    }
    const hz = midiToHzWithCents(m, detuneCents);
    return { pitchArg: Number(hz.toFixed(3)), detuneCents };
  }

  _triggerKeyMechanicalNoise(vel, time) {
    const chain = this.chain;
    if (!chain || !chain.keyNoiseSynth) return;
    if (!this.pedalState.felt && this.params.condition < 15) return;
    if (time - this._lastNoiseTime < 0.008) return;
    this._lastNoiseTime = Math.max(time, this._lastNoiseTime + 0.004);
    const noiseVel = Math.max(0.12, Math.min(0.85, vel * 0.85));
    try {
      chain.keyNoiseSynth.triggerAttackRelease(0.03, this._lastNoiseTime, noiseVel);
    } catch (_) {}
  }

  triggerDamperReleaseNoise() {
    const chain = this.chain;
    if (!chain || !chain.damperNoiseSynth) return;
    const t = Math.max(this._now() + 0.004, this._lastNoiseTime + 0.006);
    this._lastNoiseTime = t;
    try {
      chain.damperNoiseSynth.triggerAttackRelease(0.042, t, 0.48);
    } catch (_) {}
  }

  setIsMidiHeldCheck(fn) {
    this._isMidiHeldCheck = typeof fn === 'function' ? fn : null;
  }

  _evictOldestTrainerVoiceIfNeeded(safeTime) {
    if (this._activeTrainerVoices.length < MAX_TRAINER_VOICES || !this.sampler) return;
    let victimIdx = -1;
    if (this._isMidiHeldCheck) {
      victimIdx = this._activeTrainerVoices.findIndex((v) => !this._isMidiHeldCheck(v.midi));
    }
    if (victimIdx < 0) victimIdx = 0;
    const [victim] = this._activeTrainerVoices.splice(victimIdx, 1);
    if (!victim) return;
    const cur = this._activeTrainerByMidi.get(victim.midi);
    if (cur && cur.pitchArg === victim.pitchArg) {
      this._activeTrainerByMidi.delete(victim.midi);
    }
    try {
      this.sampler.triggerRelease(victim.pitchArg, safeTime);
    } catch (_) {}
  }

  // Đánh nốt trực tiếp độ trễ cực thấp (0ms lookAhead, KHÔNG Micro-Roll)
  triggerLiveNoteOn(midi, velocity = 0.82, requestedTime = null) {
    if (!this.isLoaded()) {
      this.preload();
      return false;
    }
    this.setRouting('trainer');

    const m = clampMidi(midi);
    const vel = this._shapeVelocity(velocity, true);
    const safeTime = Number.isFinite(requestedTime) ? requestedTime : this._immediate();
    const { pitchArg } = this._computePitchArg(m, true);

    if (this._activeTrainerByMidi.has(m)) {
      const prev = this._activeTrainerByMidi.get(m);
      try {
        this.sampler.triggerRelease(prev.pitchArg, safeTime);
      } catch (_) {}
      this._activeTrainerVoices = this._activeTrainerVoices.filter((v) => v !== prev);
      this._activeTrainerByMidi.delete(m);
    }

    this._evictOldestTrainerVoiceIfNeeded(safeTime);

    try {
      this.sampler.triggerAttack(pitchArg, safeTime, vel);
      const entry = { midi: m, pitchArg, pressedAt: safeTime };
      this._activeTrainerVoices.push(entry);
      this._activeTrainerByMidi.set(m, entry);
      this._triggerKeyMechanicalNoise(vel, safeTime);
      return true;
    } catch (_) {
      return false;
    }
  }

  triggerLiveNoteOff(midi, requestedTime = null) {
    const m = clampMidi(midi);
    const entry = this._activeTrainerByMidi.get(m);
    if (!entry || !this.sampler) return;
    this._activeTrainerByMidi.delete(m);
    this._activeTrainerVoices = this._activeTrainerVoices.filter((v) => v !== entry);

    const safeTime = Number.isFinite(requestedTime) ? requestedTime : this._immediate();
    try {
      this.sampler.triggerRelease(entry.pitchArg, safeTime);
    } catch (_) {}
  }

  triggerAttack(midi, velocity = 0.82, requestedTime = null) {
    return this.triggerLiveNoteOn(midi, velocity, requestedTime);
  }

  noteOn(midi, velocity = 0.82, requestedTime = null) {
    return this.triggerLiveNoteOn(midi, velocity, requestedTime);
  }

  triggerRelease(midi, requestedTime = null) {
    return this.triggerLiveNoteOff(midi, requestedTime);
  }

  noteOff(midi, requestedTime = null) {
    return this.triggerLiveNoteOff(midi, requestedTime);
  }

  triggerAttackRelease(midi, durationSec = 0.65, requestedTime = null, velocity = 0.8) {
    if (!this.isLoaded()) {
      this.preload();
      return false;
    }
    this.setRouting('trainer');

    const m = clampMidi(midi);
    const dur = Number.isFinite(durationSec) ? Math.max(0.05, Math.min(6, durationSec)) : 0.65;
    const vel = this._shapeVelocity(velocity, true);
    const safeTime = this._safeTime(requestedTime, 'trainer');
    const { pitchArg } = this._computePitchArg(m, true);

    try {
      this.sampler.triggerAttackRelease(pitchArg, dur, safeTime, vel);
      this._triggerKeyMechanicalNoise(vel, safeTime);
      return true;
    } catch (_) {
      return false;
    }
  }

  releaseAll() {
    const t = this._safeTime(null, 'trainer');
    if (this.sampler) {
      this._activeTrainerVoices.forEach((entry) => {
        try {
          this.sampler.triggerRelease(entry.pitchArg, t);
        } catch (_) {}
      });
      try {
        this.sampler.releaseAll();
      } catch (_) {}
    }
    this._activeTrainerVoices = [];
    this._activeTrainerByMidi.clear();
  }

  // ============================================================================
  // Studio Chords Routing (Sáng tác Beat: u4_felt / grand_sampled -> chung Sampler)
  // ============================================================================
  triggerStudioChordNote(midi, durationSec = 0.6, requestedTime = null, velocity = 0.72, mode = 'u4_felt') {
    if (!this.isLoaded()) {
      this.preload();
      return false;
    }

    const targetMode = mode === 'grand_sampled' ? 'grand_sampled' : 'u4_felt';
    this.studioMode = targetMode;
    this.setRouting('studio');

    const m = clampMidi(midi);
    const dur = Number.isFinite(durationSec) ? Math.max(0.05, Math.min(6, durationSec)) : 0.6;
    const vel = Math.max(0.05, Math.min(0.9, Number(velocity) || 0.72));
    const safeTime = this._safeTime(requestedTime, 'studio');
    const pitchArg = midiToToneNoteName(m);

    this._activeStudioVoices = this._activeStudioVoices.filter((v) => v.releaseAt > safeTime - 0.05);
    while (this._activeStudioVoices.length >= MAX_STUDIO_VOICES) {
      this._activeStudioVoices.shift();
    }

    try {
      this.sampler.triggerAttackRelease(pitchArg, dur, safeTime, vel);
      this._activeStudioVoices.push({ midi: m, pitchArg, releaseAt: safeTime + dur + 0.35 });
      return true;
    } catch (_) {
      return false;
    }
  }

  releaseStudioAll() {
    this._activeStudioVoices = [];
    if (this.sampler) {
      try {
        this.sampler.releaseAll();
      } catch (_) {}
    }
  }
}

const GLOBAL_PIANO_KEY = '__HEVOS_SHARED_PIANO_ENGINE__';
export const pianoEngine =
  (typeof globalThis !== 'undefined' && globalThis[GLOBAL_PIANO_KEY]) || new PianoEngine();
if (typeof globalThis !== 'undefined') {
  globalThis[GLOBAL_PIANO_KEY] = pianoEngine;
}
