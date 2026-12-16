// ============================================================================
// pianoEngine.js — Động cơ Piano Cơ Thu Thật (Salamander Grand Piano + U4 Felt I)
// Dùng chung bộ mẫu AudioBuffer cho cả Phòng tập Tự do 88 phím & Sáng tác Beat
// Bảo toàn Headroom phòng thu (Sampler -11 dB -> Felt EQ -> LPF -> Master Limiter -2.5 dBFS)
// ============================================================================

const SALAMANDER_BASE_URL = 'https://tonejs.github.io/audio/salamander/';

const SALAMANDER_URLS = {
  A0: 'A0.mp3',
  C1: 'C1.mp3',
  'D#1': 'Ds1.mp3',
  'F#1': 'Fs1.mp3',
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
  A6: 'A6.mp3',
  C7: 'C7.mp3',
  'D#7': 'Ds7.mp3',
  'F#7': 'Fs7.mp3',
  A7: 'A7.mp3',
  C8: 'C8.mp3',
};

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

// Hash tất định tạo độ lệch cao độ siêu nhỏ (±cents) ổn định cho từng phím khi tăng Condition -> Worn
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

    this.statusState = 'idle'; // 'idle' | 'loading' | 'ready' | 'fallback'
    this.lastError = null;
    this._statusListeners = new Set();

    // Shared Salamander decoded AudioBuffers map ({ A0: AudioBuffer, ... })
    this._sharedAudioBuffers = null;
    this._loadPromise = null;
    this._toneBuffersHolder = null;

    // Trạng thái 4 thông số & 4 bàn đạp cho Phòng Đàn 88 phím
    this.params = {
      dynamics: 55, // 0..100
      reverb: 32,   // 0..100
      condition: 20, // 0 (Mint) .. 100 (Worn)
    };
    this.pedalState = {
      soft: false,
      felt: true, // Mặc định bật thanh nỉ U4 Felt I
      sustain: false,
    };

    // Trainer audio chain
    this.trainerChain = null;
    this._activeTrainerVoices = []; // [{ midi, pitchArg, pressedAt }]
    this._activeTrainerByMidi = new Map();
    this._isMidiHeldCheck = null;
    this._lastTrainerTime = 0;
    this._lastNoiseTime = 0;

    // Studio audio chain (chia sẻ chung bộ mẫu đã giải mã)
    this.studioChain = null;
    this.studioMode = 'u4_felt';
    this._activeStudioVoices = []; // [{ midi, pitchArg, releaseAt }]
    this._lastStudioTime = 0;
  }

  getStatus() {
    if (this.statusState === 'ready') {
      return {
        state: 'ready',
        label: this.pedalState.felt ? 'U4 Felt Piano Sẵn Sàng' : 'Grand Piano Sẵn Sàng',
      };
    }
    if (this.statusState === 'loading') {
      return {
        state: 'loading',
        label: 'Đang nạp tiếng đàn cơ...',
      };
    }
    if (this.statusState === 'fallback') {
      return {
        state: 'fallback',
        label: 'Chế độ Đàn dự phòng (Offline)',
      };
    }
    return {
      state: 'idle',
      label: 'Đang chuẩn bị đàn cơ...',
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

  init(Tone, { trainerDest = null, studioDest = null } = {}) {
    if (!Tone) return;
    this.Tone = Tone;
    if (trainerDest) this.trainerDest = trainerDest;
    if (studioDest) this.studioDest = studioDest;

    if (this.trainerDest && !this.trainerChain) {
      this._buildTrainerChain();
    }
    if (this.studioDest && !this.studioChain) {
      this._buildStudioChain();
    }
  }

  _now() {
    const Tone = this.Tone || (typeof window !== 'undefined' ? window.Tone : null);
    if (!Tone) return 0;
    const ctx = typeof Tone.getContext === 'function' ? Tone.getContext() : Tone.context;
    return ctx && typeof ctx.now === 'function' ? ctx.now() : typeof Tone.now === 'function' ? Tone.now() : 0;
  }

  _safeTime(requested, bucket = 'trainer') {
    const base = Number.isFinite(requested) ? requested : this._now() + 0.004;
    if (bucket === 'studio') {
      const next = Math.max(base, this._lastStudioTime + 0.0008);
      this._lastStudioTime = next;
      return next;
    }
    const next = Math.max(base, this._lastTrainerTime + 0.0008);
    this._lastTrainerTime = next;
    return next;
  }

  _createAcousticChain(destNode, { defaultFelt = true, defaultReverb = 0.14 } = {}) {
    const Tone = this.Tone;
    if (!Tone || !destNode) return null;

    const feltEq = new Tone.EQ3({
      lowFrequency: 260,
      highFrequency: 3500,
      low: defaultFelt ? 2.5 : 0.4,
      mid: 0,
      high: defaultFelt ? -2.5 : 0,
    });

    const warmFilter = new Tone.Filter({
      type: 'lowpass',
      frequency: defaultFelt ? 2250 : 4800,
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
    const reverbGain = new Tone.Gain(defaultReverb);
    const outGain = new Tone.Gain(1.0);

    // Fallback PolySynth phát ngay lập tức trong lúc tải mẫu hoặc khi offline
    const fallbackSynth = new Tone.PolySynth(Tone.Synth, {
      volume: -13,
      oscillator: {
        type: 'custom',
        partials: [1, 0.45, 0.18, 0.07, 0.025],
      },
      envelope: {
        attack: 0.015,
        decay: 1.35,
        sustain: 0.18,
        release: 0.35,
      },
    });
    fallbackSynth.maxPolyphony = 14;

    feltEq.connect(warmFilter);
    warmFilter.connect(dryGain);
    warmFilter.connect(reverbHpf);
    dryGain.connect(outGain);
    reverbHpf.connect(reverb);
    reverb.connect(reverbGain);
    reverbGain.connect(outGain);
    outGain.connect(destNode);

    fallbackSynth.connect(feltEq);

    // Mạch tiếng cơ học búa nỉ & nhả damper (chỉ tạo cho Trainer hoặc dùng khi cần)
    const keyNoiseFilter = new Tone.Filter({ type: 'bandpass', frequency: 420, Q: 1.8 });
    const keyNoiseGain = new Tone.Gain(0.028); // ~ -31 dB
    const keyNoiseSynth = new Tone.NoiseSynth({
      noise: { type: 'brown' },
      envelope: { attack: 0.003, decay: 0.028, sustain: 0, release: 0.012 },
      volume: -6,
    });
    keyNoiseSynth.connect(keyNoiseFilter);
    keyNoiseFilter.connect(keyNoiseGain);
    keyNoiseGain.connect(outGain);

    const damperNoiseFilter = new Tone.Filter({ type: 'bandpass', frequency: 320, Q: 1.4 });
    const damperNoiseGain = new Tone.Gain(0.02); // ~ -34 dB
    const damperNoiseSynth = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.006, decay: 0.045, sustain: 0, release: 0.02 },
      volume: -8,
    });
    damperNoiseSynth.connect(damperNoiseFilter);
    damperNoiseFilter.connect(damperNoiseGain);
    damperNoiseGain.connect(outGain);

    const chain = {
      feltEq,
      warmFilter,
      dryGain,
      reverbHpf,
      reverb,
      reverbGain,
      outGain,
      fallbackSynth,
      sampler: null,
      keyNoiseFilter,
      keyNoiseGain,
      keyNoiseSynth,
      damperNoiseGain,
      damperNoiseSynth,
    };

    if (this._sharedAudioBuffers) {
      this._attachSamplerToChain(chain);
    }

    return chain;
  }

  _buildTrainerChain() {
    if (!this.Tone || !this.trainerDest || this.trainerChain) return;
    this.trainerChain = this._createAcousticChain(this.trainerDest, {
      defaultFelt: this.pedalState.felt,
      defaultReverb: this._computeReverbGain(),
    });
    this._syncTrainerChainTone();
  }

  _buildStudioChain() {
    if (!this.Tone || !this.studioDest || this.studioChain) return;
    const isFelt = this.studioMode !== 'grand_sampled';
    this.studioChain = this._createAcousticChain(this.studioDest, {
      defaultFelt: isFelt,
      defaultReverb: 0.13,
    });
    this._syncStudioChainTone();
  }

  _attachSamplerToChain(chain) {
    if (!chain || chain.sampler || !this.Tone || !this._sharedAudioBuffers) return;
    try {
      const sampler = new this.Tone.Sampler({
        urls: this._sharedAudioBuffers,
        release: 0.28,
        attack: 0.005,
        volume: -11,
      });
      sampler.connect(chain.feltEq);
      chain.sampler = sampler;
    } catch (err) {
      console.warn('[HEVOS PianoEngine] Không thể gắn shared sampler:', err);
    }
  }

  preload() {
    const Tone = this.Tone || (typeof window !== 'undefined' ? window.Tone : null);
    if (!Tone) return Promise.resolve(false);
    this.Tone = Tone;

    if (this.statusState === 'ready' && this._sharedAudioBuffers) {
      if (this.trainerChain && !this.trainerChain.sampler) this._attachSamplerToChain(this.trainerChain);
      if (this.studioChain && !this.studioChain.sampler) this._attachSamplerToChain(this.studioChain);
      return Promise.resolve(true);
    }

    if (this._loadPromise) return this._loadPromise;

    this.statusState = 'loading';
    this._notifyStatus();

    this._loadPromise = new Promise((resolve) => {
      let settled = false;
      const finishFallback = (err) => {
        if (settled) return;
        settled = true;
        this.lastError = err ? String(err.message || err) : 'unknown';
        if (err) {
          console.warn('[HEVOS PianoEngine] Nạp Salamander thất bại, dùng chế độ dự phòng:', err);
        }
        this.statusState = 'fallback';
        this._notifyStatus();
        resolve(false);
      };

      try {
        const buffers = new Tone.ToneAudioBuffers({
          urls: SALAMANDER_URLS,
          baseUrl: SALAMANDER_BASE_URL,
          onload: () => {
            if (settled) return;
            settled = true;
            const map = {};
            Object.keys(SALAMANDER_URLS).forEach((noteKey) => {
              try {
                const tb = buffers.get(noteKey);
                const raw = tb && typeof tb.get === 'function' ? tb.get() : tb;
                if (raw) map[noteKey] = raw;
              } catch (_) {}
            });
            this._toneBuffersHolder = buffers;
            if (Object.keys(map).length === 0) {
              this.statusState = 'fallback';
              this._notifyStatus();
              resolve(false);
              return;
            }
            this._sharedAudioBuffers = map;
            if (this.trainerChain) this._attachSamplerToChain(this.trainerChain);
            if (this.studioChain) this._attachSamplerToChain(this.studioChain);
            this.statusState = 'ready';
            this._notifyStatus();
            resolve(true);
          },
          onerror: (err) => finishFallback(err),
        });

        // Phòng hờ timeout mạng quá lâu (25s) -> tự chuyển sang fallback êm ái
        setTimeout(() => {
          if (!settled && this.statusState === 'loading') {
            finishFallback(new Error('Sample load timeout'));
          }
        }, 25000);
        void buffers;
      } catch (err) {
        finishFallback(err);
      }
    });

    return this._loadPromise;
  }

  _computeReverbGain() {
    const revNorm = Math.max(0, Math.min(1, Number(this.params.reverb) / 100));
    const sustainBonus = this.pedalState.sustain ? 0.05 : 0;
    return Math.min(0.42, revNorm * 0.36 + sustainBonus);
  }

  _syncTrainerChainTone() {
    const chain = this.trainerChain;
    if (!chain || !this.Tone) return;
    const now = this._now();
    const isFelt = Boolean(this.pedalState.felt);
    const isSoft = Boolean(this.pedalState.soft);
    const condNorm = Math.max(0, Math.min(1, Number(this.params.condition) / 100));

    // Khi bật Felt: 1900–2600 Hz (hơi tối ấm hơn khi Worn); tắt Felt: 4800 Hz sáng rõ không rè
    const feltBase = 2350 - condNorm * 280; // ~2290 Hz ở default condition=20
    const baseCutoff = isFelt ? feltBase : 4800;
    const targetCutoff = Math.max(1200, isSoft ? baseCutoff - 400 : baseCutoff);
    const targetRev = this._computeReverbGain();

    try {
      chain.warmFilter.frequency.rampTo(targetCutoff, 0.035);
      chain.feltEq.low.rampTo(isFelt ? 2.5 : 0.4, 0.04);
      chain.feltEq.high.rampTo(isFelt ? -2.5 : 0, 0.04);
      chain.reverbGain.gain.rampTo(targetRev, 0.04);
      // Tăng nhẹ tiếng búa cơ học khi Condition dần sang Worn
      const noiseLevel = (isFelt ? 0.026 : 0.014) * (0.75 + condNorm * 0.9);
      chain.keyNoiseGain.gain.rampTo(noiseLevel, 0.04);
      void now;
    } catch (_) {
      chain.warmFilter.frequency.value = targetCutoff;
      chain.feltEq.low.value = isFelt ? 2.5 : 0.4;
      chain.feltEq.high.value = isFelt ? -2.5 : 0;
      chain.reverbGain.gain.value = targetRev;
    }
  }

  _syncStudioChainTone() {
    const chain = this.studioChain;
    if (!chain || !this.Tone) return;
    const isFelt = this.studioMode !== 'grand_sampled';
    const targetCutoff = isFelt ? 2250 : 4650;
    try {
      chain.warmFilter.frequency.rampTo(targetCutoff, 0.035);
      chain.feltEq.low.rampTo(isFelt ? 2.5 : 0.5, 0.04);
      chain.feltEq.high.rampTo(isFelt ? -2.5 : 0, 0.04);
      chain.reverbGain.gain.rampTo(isFelt ? 0.14 : 0.12, 0.04);
    } catch (_) {
      chain.warmFilter.frequency.value = targetCutoff;
      chain.feltEq.low.value = isFelt ? 2.5 : 0.5;
      chain.feltEq.high.value = isFelt ? -2.5 : 0;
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
    this._syncTrainerChainTone();
  }

  getPedalState() {
    return { ...this.pedalState };
  }

  setPedalState(partial = {}) {
    const prevFelt = this.pedalState.felt;
    if (partial.soft !== undefined) this.pedalState.soft = Boolean(partial.soft);
    if (partial.felt !== undefined) this.pedalState.felt = Boolean(partial.felt);
    if (partial.sustain !== undefined) this.pedalState.sustain = Boolean(partial.sustain);
    this._syncTrainerChainTone();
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
    // Dynamics thấp (0) -> nén êm (v^0.55); cao (100) -> tương phản rộng (v^1.65)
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
    const detuneCents = deterministicKeyHash(m) * (condNorm * 6.5); // ±6.5 cents tại Worn 100%
    if (Math.abs(detuneCents) < 0.15) {
      return { pitchArg: midiToToneNoteName(m), detuneCents: 0 };
    }
    const hz = midiToHzWithCents(m, detuneCents);
    return { pitchArg: Number(hz.toFixed(3)), detuneCents };
  }

  _triggerKeyMechanicalNoise(vel, time) {
    const chain = this.trainerChain;
    if (!chain || !chain.keyNoiseSynth) return;
    if (!this.pedalState.felt && this.params.condition < 15) return;
    if (time - this._lastNoiseTime < 0.008) return; // Gộp 1 tiếng búa gọn khi bấm hợp âm đồng thời
    this._lastNoiseTime = Math.max(time, this._lastNoiseTime + 0.004);
    const noiseVel = Math.max(0.12, Math.min(0.85, vel * 0.85));
    try {
      chain.keyNoiseSynth.triggerAttackRelease(0.028, this._lastNoiseTime, noiseVel);
    } catch (_) {}
  }

  triggerDamperReleaseNoise() {
    const chain = this.trainerChain;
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

  _getTrainerInstrument() {
    if (!this.trainerChain) this._buildTrainerChain();
    if (!this.trainerChain) return null;
    if (this.trainerChain.sampler && this.statusState === 'ready') {
      return this.trainerChain.sampler;
    }
    return this.trainerChain.fallbackSynth;
  }

  _evictOldestTrainerVoiceIfNeeded(safeTime) {
    if (this._activeTrainerVoices.length < MAX_TRAINER_VOICES) return;
    // Ưu tiên thu hồi giọng đang ngân bởi Sustain (không còn giữ tay/Sostenuto)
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
      victim.inst?.triggerRelease(victim.pitchArg, safeTime);
    } catch (_) {}
  }

  noteOn(midi, velocity = 0.82, requestedTime = null) {
    const inst = this._getTrainerInstrument();
    if (!inst) return;
    if (this.statusState === 'idle') this.preload();

    const m = clampMidi(midi);
    const vel = this._shapeVelocity(velocity, true);
    const safeTime = this._safeTime(requestedTime, 'trainer');
    const { pitchArg } = this._computePitchArg(m, true);

    // Nếu cùng phím bấm lại nhanh dưới Sustain -> nhả giọng cũ nhẹ nhàng để tránh cộng pha rè
    if (this._activeTrainerByMidi.has(m)) {
      const prev = this._activeTrainerByMidi.get(m);
      try {
        prev.inst?.triggerRelease(prev.pitchArg, safeTime);
      } catch (_) {}
      this._activeTrainerVoices = this._activeTrainerVoices.filter((v) => v !== prev);
      this._activeTrainerByMidi.delete(m);
    }

    this._evictOldestTrainerVoiceIfNeeded(safeTime);

    try {
      inst.triggerAttack(pitchArg, safeTime, vel);
      const entry = { midi: m, pitchArg, inst, pressedAt: safeTime };
      this._activeTrainerVoices.push(entry);
      this._activeTrainerByMidi.set(m, entry);
      this._triggerKeyMechanicalNoise(vel, safeTime);
    } catch (_) {}
  }

  noteOff(midi, requestedTime = null) {
    const m = clampMidi(midi);
    const entry = this._activeTrainerByMidi.get(m);
    if (!entry) return;
    this._activeTrainerByMidi.delete(m);
    this._activeTrainerVoices = this._activeTrainerVoices.filter((v) => v !== entry);

    const safeTime = this._safeTime(requestedTime, 'trainer');
    try {
      entry.inst?.triggerRelease(entry.pitchArg, safeTime);
    } catch (_) {}
  }

  triggerAttackRelease(midi, durationSec = 0.65, requestedTime = null, velocity = 0.8) {
    const inst = this._getTrainerInstrument();
    if (!inst) return;
    if (this.statusState === 'idle') this.preload();

    const m = clampMidi(midi);
    const dur = Number.isFinite(durationSec) ? Math.max(0.05, Math.min(6, durationSec)) : 0.65;
    const vel = this._shapeVelocity(velocity, true);
    const safeTime = this._safeTime(requestedTime, 'trainer');
    const { pitchArg } = this._computePitchArg(m, true);

    try {
      inst.triggerAttackRelease(pitchArg, dur, safeTime, vel);
      this._triggerKeyMechanicalNoise(vel, safeTime);
    } catch (_) {}
  }

  releaseAll() {
    const t = this._safeTime(null, 'trainer');
    this._activeTrainerVoices.forEach((entry) => {
      try {
        entry.inst?.triggerRelease(entry.pitchArg, t);
      } catch (_) {}
    });
    this._activeTrainerVoices = [];
    this._activeTrainerByMidi.clear();
    if (this.trainerChain) {
      try { this.trainerChain.sampler?.releaseAll(); } catch (_) {}
      try { this.trainerChain.fallbackSynth?.releaseAll(); } catch (_) {}
    }
  }

  // ============================================================================
  // Studio Chords Routing (Sáng tác Beat: u4_felt / grand_sampled)
  // ============================================================================
  triggerStudioChordNote(midi, durationSec = 0.6, requestedTime = null, velocity = 0.72, mode = 'u4_felt') {
    if (!this.studioChain) this._buildStudioChain();
    if (!this.studioChain) return;
    if (this.statusState === 'idle') this.preload();

    const targetMode = mode === 'grand_sampled' ? 'grand_sampled' : 'u4_felt';
    if (this.studioMode !== targetMode) {
      this.studioMode = targetMode;
      this._syncStudioChainTone();
    }

    const inst =
      this.studioChain.sampler && this.statusState === 'ready'
        ? this.studioChain.sampler
        : this.studioChain.fallbackSynth;
    if (!inst) return;

    const m = clampMidi(midi);
    const dur = Number.isFinite(durationSec) ? Math.max(0.05, Math.min(6, durationSec)) : 0.6;
    const vel = Math.max(0.05, Math.min(0.9, Number(velocity) || 0.72));
    const safeTime = this._safeTime(requestedTime, 'studio');
    const pitchArg = midiToToneNoteName(m);

    // Dọn các giọng studio đã kết thúc & giới hạn polyphony chống quá tải hợp âm dài
    this._activeStudioVoices = this._activeStudioVoices.filter((v) => v.releaseAt > safeTime - 0.05);
    while (this._activeStudioVoices.length >= MAX_STUDIO_VOICES) {
      this._activeStudioVoices.shift();
    }

    try {
      inst.triggerAttackRelease(pitchArg, dur, safeTime, vel);
      this._activeStudioVoices.push({ midi: m, pitchArg, releaseAt: safeTime + dur + 0.35 });
    } catch (_) {}
  }

  releaseStudioAll() {
    this._activeStudioVoices = [];
    if (this.studioChain) {
      try { this.studioChain.sampler?.releaseAll(); } catch (_) {}
      try { this.studioChain.fallbackSynth?.releaseAll(); } catch (_) {}
    }
  }
}

const GLOBAL_PIANO_KEY = '__HEVOS_SHARED_PIANO_ENGINE__';
export const pianoEngine =
  (typeof globalThis !== 'undefined' && globalThis[GLOBAL_PIANO_KEY]) || new PianoEngine();
if (typeof globalThis !== 'undefined') {
  globalThis[GLOBAL_PIANO_KEY] = pianoEngine;
}
