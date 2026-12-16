// ============================================================================
// audioEngine.js — Bộ máy Âm thanh Tone.js: Đệm hợp âm có hồn, 4 chất tiếng,
// 4 kiểu đệm, Nhịp trống, Giai điệu, Giọng thu nháp, Mixer 4 kênh & Xuất Audio
// ============================================================================

import { buildBarChordEvents, midiToToneNote } from './theory.js?v=48';
import { getSeqPresetById } from './stepSequencer.js?v=48';
import { pianoEngine } from './pianoEngine.js?v=48';

const getToneContext = (Tone) =>
  Tone && typeof Tone.getContext === 'function' ? Tone.getContext() : Tone?.context;
const getToneTransport = (Tone) =>
  Tone && typeof Tone.getTransport === 'function' ? Tone.getTransport() : Tone?.Transport;
const getToneDestination = (Tone) =>
  Tone && typeof Tone.getDestination === 'function' ? Tone.getDestination() : Tone?.Destination;
const getToneNow = (Tone) => {
  const ctx = getToneContext(Tone);
  if (ctx && typeof ctx.now === 'function') return ctx.now();
  return Tone && typeof Tone.now === 'function' ? Tone.now() : 0;
};

export const CHORD_TIMBRES = [
  { id: 'u4_felt',       label: 'U4 Felt Piano (Thu thật)' },
  { id: 'grand_sampled', label: 'Grand Piano (Thu thật)' },
  { id: 'dark_brass',    label: 'Dark Brass (K-Pop)' },
  { id: 'stage_pluck',   label: 'Stage Pluck / Lead' },
  { id: 'rhodes',        label: 'Rhodes / EP Ấm' },
  { id: 'modern_piano',  label: 'Piano Pop Trầm Ấm' },
  { id: 'piano',         label: 'Grand Piano Êm' },
  { id: 'pad',           label: 'Pad Lo-Fi Mơ Màng' },
  { id: 'guitar',        label: 'Guitar Acoustic Gảy' },
];

export const CHORD_STYLES = [
  {
    id: 'vocal_pocket',
    group: 'Đệm Phím Piano Cơ Bản',
    shortLabel: 'Đệm Hát Quốc Dân',
    label: 'Đệm Hát Quốc Dân (1 – 2& – 3)',
    desc: 'Đệm Hát Quốc Dân · Bass phách 1, vuốt rải 22ms, nảy êm bước 7, đặt lại bước 9, chừa phách 4 cho ca sĩ lấy hơi. Né giọng hát, hợp Pop/Ballad/Indie/R&B.',
  },
  {
    id: 'warm_pulse',
    group: 'Đệm Phím Piano Cơ Bản',
    shortLabel: 'Phách Đều Ấm',
    label: 'Đệm Phách Đều Ấm (Pop Pulse)',
    desc: 'Phách Đều Ấm · Dập 4 phách với đường cong lực 0.78 – 0.50 – 0.68 – 0.46, Bass phách 1 & 3, hợp điệp khúc Pop/V-Pop cần độ đẩy nhịp đều.',
  },
  {
    id: 'airy_roll',
    group: 'Đệm Phím Piano Cơ Bản',
    shortLabel: 'Rải Ngân Thoáng',
    label: 'Rải Ngân Thoáng (Airy Sustain Roll)',
    desc: 'Rải Ngân Thoáng · Một cú vuốt rải thong thả 42ms rồi ngân như đạp Sustain Pedal cả ô. Hợp Intro, Verse êm hoặc đoạn vocal dày chữ.',
  },
  {
    id: 'yg_bounce',
    group: 'Đệm Sân Khấu · K-Pop / US-UK',
    shortLabel: 'YG Stage Bounce',
    label: 'YG / K-Pop Stage Bounce',
    desc: 'K-Pop / YG Stage · Dập staccato dứt khoát, chừa khoảng thở cho rap/vocal, drop 808 bùng nổ.',
  },
  {
    id: 'usuk_stage',
    group: 'Đệm Sân Khấu · K-Pop / US-UK',
    shortLabel: 'US-UK Stage Pop',
    label: 'US-UK Anthemic Stage Pop',
    desc: 'US-UK Stage Pop · Synth pulse tràn năng lượng sân vận động kết hợp quãng 8 cao trào.',
  },
  {
    id: 'alt_punk',
    group: 'Đệm Sân Khấu · K-Pop / US-UK',
    shortLabel: 'GD Alt-Pop Bounce',
    label: 'GD Alt-Pop / Avant-Garde',
    desc: 'GD Alt-Pop · Nhấn phách nghịch cá tính cùng bass chạy đều kiểu Crooked / Sober.',
  },
  {
    id: 'block',
    group: 'Đệm Phím Piano Cơ Bản',
    shortLabel: 'Block Chord',
    label: 'Block Chord (Cùng lúc)',
    desc: 'Block Chord · Bấm các nốt hợp âm cùng lúc. Phù hợp đoạn cần chắc nhịp, cao trào hoặc đệm hát đơn giản.',
  },
  {
    id: 'broken_1357',
    group: 'Đệm Phím Piano Cơ Bản',
    shortLabel: 'Broken 1-3-5 / 1-3-5-7',
    label: 'Broken 1-3-5 / 1-3-5-7',
    desc: 'Broken Chord / Arpeggio · Chơi từng nốt theo thứ tự 1-3-5 hoặc 1-3-5-7. Phù hợp Ballad, Pop và đoạn cần chuyển động.',
  },
  {
    id: 'pattern_158',
    group: 'Đệm Phím Piano Cơ Bản',
    shortLabel: 'Rải 1-5-8 Piano',
    label: 'Rải 1-5-8 Piano',
    desc: 'Rải 1-5-8 · Quy tắc rải tay trái 1 → 5 → 8 có pedal ngân nối tiếp tay phải, chuẩn cảm giác đệm phím đàn Piano.',
  },
  {
    id: 'bass_chord',
    group: 'Đệm Phím Piano Cơ Bản',
    shortLabel: 'Bass + Chord',
    label: 'Bass + Chord (Đệm hát)',
    desc: 'Bass + Chord · Tay trái chơi nốt trầm, tay phải chơi hợp âm. Nền tảng quan trọng để đệm hát.',
  },
  {
    id: 'afrobeats_bounce',
    group: 'Đệm Beat & Groove Hiện Đại',
    shortLabel: 'Afrobeats Bounce',
    label: 'Afrobeats / Dancehall Bounce',
    desc: 'Afrobeats / Dancehall · Đệm hợp âm staccato nảy theo nhịp lệch Tresillo (1, 4, 7, 12) kết hợp bass nảy ôm sát chân Kick.',
  },
  {
    id: 'rnb',
    group: 'Đệm Beat & Groove Hiện Đại',
    shortLabel: 'R&B / Neo-Soul',
    label: 'Lơi nhịp R&B / Neo-Soul',
    desc: 'R&B / Neo-Soul · Rải lơi nhịp, đảo phách êm tai với ghost chords và bước dẫn passing bass.',
  },
  {
    id: 'pop_groove',
    group: 'Đệm Beat & Groove Hiện Đại',
    shortLabel: 'Pop Trầm Ấm',
    label: 'Pop Trầm Ấm / Pulse',
    desc: 'Pop Trầm Ấm · Bass sâu chắc nhịp kết hợp rải nốt trên tạo chiều sâu, rất hợp tiếng Piano Pop Trầm Ấm.',
  },
  {
    id: 'pop',
    group: 'Đệm Beat & Groove Hiện Đại',
    shortLabel: 'Pop Hiện Đại',
    label: 'Đệm Pop Hiện Đại',
    desc: 'Pop Hiện Đại · Chặt nhịp gọn gàng, giàu năng lượng theo từng ô nhịp.',
  },
  {
    id: 'ballad',
    group: 'Đệm Beat & Groove Hiện Đại',
    shortLabel: 'Rải Ballad',
    label: 'Rải Ballad',
    desc: 'Rải Ballad · Mềm mại có sustain pedal cảm xúc và câu đáp dịu dàng giữa các ô.',
  },
  {
    id: 'lofi',
    group: 'Đệm Beat & Groove Hiện Đại',
    shortLabel: 'Chill / Lo-Fi',
    label: 'Chill / Lo-Fi Rải Chậm',
    desc: 'Chill / Lo-Fi · Rải chậm sâu lắng, hợp với hợp âm maj7/m7 thư giãn.',
  },
  {
    id: 'strum',
    group: 'Đệm Beat & Groove Hiện Đại',
    shortLabel: 'Quạt Acoustic',
    label: 'Quạt chả Acoustic',
    desc: 'Quạt chả Acoustic · Mô phỏng lên xuống dây đàn guitar acoustic.',
  },
];

export const DRUM_PATTERNS = [
  { id: 'off',              label: 'Tắt trống' },
  { id: 'custom_seq',       label: 'Tự soạn Step Sequencer (16 bước)' },
  { id: 'afrobeats_bounce', label: 'Afrobeats / Dancehall Bounce' },
  { id: 'vpop_afro_club',   label: 'V-Pop Afro Club' },
  { id: 'afro_rnb_chill',   label: 'Afro R&B / Moombahton Chill' },
  { id: 'kpop_trap',        label: 'K-Pop / YG Trap Stage' },
  { id: 'stage_pop',        label: 'US-UK Stage Pop' },
  { id: 'alt_hiphop',       label: 'G-Dragon / Alt Bounce' },
  { id: 'metronome',        label: 'Đập nhịp Metronome' },
  { id: 'lofi',             label: 'Lo-Fi / R&B' },
  { id: 'pop',              label: 'Pop' },
  { id: 'ballad',           label: 'Ballad' },
];

export const MELODY_TIMBRES = [
  { id: 'bell',  label: 'Chuông êm / Pluck' },
  { id: 'lead',  label: 'Synth Lead ấm' },
  { id: 'flute', label: 'Sáo / Vocal Pad' },
  { id: 'ep',    label: 'Electric Piano' },
];

// Bản đồ nốt trống chuẩn General MIDI (Kênh 10 / MIDI Channel 9)
export const GM_DRUM_NOTES = {
  kick: 36,      // C1  — Bass Drum 1
  rim: 37,       // C#1 — Side Stick / Rimshot
  snare: 38,     // D1  — Acoustic Snare
  clap: 39,      // D#1 — Hand Clap
  closedHat: 42, // F#1 — Closed Hi-Hat
  openHat: 46,   // A#1 — Open Hi-Hat
  crash: 49,     // C#2 — Crash Cymbal 1
};

/**
 * Kiểm tra một kênh trên Mixer có đang phát tiếng hay không (tôn trọng cả Mute & Solo)
 */
export function isMixerChannelAudible(mixer, channelKey) {
  if (!mixer || !mixer[channelKey]) return true;
  const anySolo = Object.values(mixer).some((ch) => Boolean(ch && ch.solo));
  const ch = mixer[channelKey];
  return !ch.muted && (!anySolo || Boolean(ch.solo));
}

/**
 * Hàm nhiễu giả ngẫu nhiên thuần (deterministic) trả về giá trị trong [-1, 1]
 * giúp độ tự nhiên (Humanize) nghe phiêu như người thật và đồng nhất giữa trình phát & xuất MIDI.
 */
function deterministicUnit(seed) {
  const x = Math.sin(seed * 12.9898 + 78.233) * 43758.5453123;
  return (x - Math.floor(x)) * 2 - 1;
}

/**
 * Áp dụng độ lơi Swing cho các phách lẻ (đồng bộ giữa Hợp âm, Bass và Trống)
 */
export function applySwingBeat(beat, totalBeats, chordStyle = 'rnb', drumPattern = 'lofi', humanize = 55) {
  const humanAmt = Math.max(0, Math.min(100, Number(humanize) || 0)) / 100;
  const isTightStage =
    chordStyle === 'yg_bounce' ||
    chordStyle === 'usuk_stage' ||
    drumPattern === 'kpop_trap' ||
    drumPattern === 'stage_pop';
  const isAfroGroove =
    chordStyle === 'afrobeats_bounce' ||
    drumPattern === 'afrobeats_bounce' ||
    drumPattern === 'vpop_afro_club' ||
    drumPattern === 'afro_rnb_chill';
  const swingAmountBeats =
    (isTightStage
      ? 0.004
      : isAfroGroove
        ? 0.110
        : chordStyle === 'alt_punk' || drumPattern === 'alt_hiphop'
          ? 0.015
          : chordStyle === 'rnb' || drumPattern === 'lofi'
            ? 0.045
            : 0.020) * humanAmt;

  const frac = beat - Math.floor(beat);
  let b = beat;
  if (Math.abs(frac - 0.5) < 0.04) {
    b += swingAmountBeats;
  } else if (Math.abs(frac - 0.75) < 0.04) {
    b += swingAmountBeats * 0.60;
  } else if (Math.abs(frac - 0.25) < 0.04) {
    b += swingAmountBeats * 0.25;
  }
  return Math.max(0, Math.min(totalBeats - 0.03, b));
}

/**
 * Hàm thuần sinh toàn bộ sự kiện nốt Hợp âm (tay phải) và Bass nền cho cả vòng lặp.
 * Hỗ trợ:
 *   - Sinh tự động từ vòng hợp âm (Smart Voice Leading, Split-Bar, Per-Bar barStyle)
 *   - Hoặc dùng nguyên nốt chỉnh tay từ Piano Roll (useCustomChordNotes = true & customChordNotes)
 * Dùng chung 100% cho Tone.js playback, Offline Render, Vocal Studio & Xuất MIDI (.mid)!
 */
export function generateAccompanimentEvents({
  voicedChords = [],
  totalBars = 4,
  bpm = 84,
  chordStyle = 'rnb',
  drumPattern = 'lofi',
  humanize = 55,
  useCustomChordNotes = false,
  customChordNotes = null,
}) {
  const totalBeats = totalBars * 4;
  const clampedBpm = Math.max(40, Math.min(240, Number(bpm) || 84));
  const beatsPerSec = clampedBpm / 60;
  const humanAmt = Math.max(0, Math.min(100, Number(humanize) || 0)) / 100;

  const chordEvents = [];
  const bassEvents = [];
  const allEvents = [];

  if (useCustomChordNotes && Array.isArray(customChordNotes)) {
    customChordNotes.forEach((n) => {
      if (!n || !Number.isFinite(Number(n.midi)) || !Number.isFinite(Number(n.startBeat))) return;
      const sb = Number(n.startBeat);
      if (sb < 0 || sb >= totalBeats) return;
      const startBeat = Number(Math.max(0, Math.min(totalBeats - 0.04, sb)).toFixed(5));
      const rawDur = Number(n.durationBeats ?? n.durationBeat ?? 0.5);
      const safeDur = Number.isFinite(rawDur) ? rawDur : 0.5;
      const durationBeat = Number(Math.max(0.06, Math.min(safeDur, totalBeats - startBeat)).toFixed(5));
      const midi = Math.max(0, Math.min(127, Math.round(Number(n.midi))));
      const rawVel = Number(n.velocity);
      const velocity = Number(Math.max(0.15, Math.min(0.96, Number.isFinite(rawVel) ? rawVel : 0.72)).toFixed(3));
      const role = n.role === 'bass' ? 'bass' : n.role === 'chord' ? 'chord' : midi < 52 ? 'bass' : 'chord';

      const noteEvent = { midi, startBeat, durationBeat, velocity, role };
      allEvents.push(noteEvent);
    });

    allEvents.sort((a, b) => a.startBeat - b.startBeat || a.midi - b.midi);
    allEvents.forEach((ev) => {
      if (ev.role === 'bass') bassEvents.push(ev);
      else chordEvents.push(ev);
    });
    return { chordEvents, bassEvents, allEvents };
  }

  const lenChords = voicedChords.length;
  voicedChords.slice(0, totalBars).forEach((vc, barIdx) => {
    const nextVc = lenChords > 0 ? voicedChords[(barIdx + 1) % Math.min(lenChords, totalBars)] : null;
    const barEvents = buildBarChordEvents(vc, barIdx, chordStyle, nextVc, totalBars, clampedBpm);
    barEvents.forEach((ev, evIdx) => {
      // Nốt của 3 kiểu Đệm Hát đã mang sẵn Micro-Roll / Micro-Timing / Velocity chuẩn -> giữ nguyên 100%
      if (ev.humanized) {
        const hStart = Math.max(0, Math.min(totalBeats - 0.04, ev.startBeat));
        const hRawDur = ev.durationBeat ?? ev.durationBeats ?? 0.5;
        const hDur = Math.max(0.08, Math.min(hRawDur, totalBeats - hStart));
        const hEvent = {
          midi: Math.max(0, Math.min(127, Math.round(ev.midi))),
          startBeat: Number(hStart.toFixed(5)),
          durationBeat: Number(hDur.toFixed(5)),
          velocity: Number(Math.max(0.15, Math.min(0.96, ev.velocity)).toFixed(3)),
          role: ev.role === 'bass' ? 'bass' : 'chord',
        };
        allEvents.push(hEvent);
        if (hEvent.role === 'bass') bassEvents.push(hEvent);
        else chordEvents.push(hEvent);
        return;
      }
      const swungBeat = applySwingBeat(
        ev.startBeat,
        totalBeats,
        chordStyle,
        drumPattern,
        humanize
      );

      // Humanize tinh tế bám chắc nhịp chính (Bass giữ chắc grid, Chord lơi nhẹ ±2.5ms)
      const seed = (barIdx + 1) * 131 + (evIdx + 1) * 37 + ev.midi * 7;
      const timeNoise = deterministicUnit(seed);
      const velNoise = deterministicUnit(seed + 503);

      const beatFrac = ev.startBeat - Math.floor(ev.startBeat);
      const isDownbeat = beatFrac < 0.01 || beatFrac > 0.99;
      const maxJitterSec = (ev.role === 'bass' ? (isDownbeat ? 0 : 0.0015) : 0.004) * humanAmt;
      let jitterBeats = timeNoise * maxJitterSec * beatsPerSec;
      if (swungBeat + jitterBeats < 0) jitterBeats = 0;

      const startBeat = Math.max(0, Math.min(totalBeats - 0.04, swungBeat + jitterBeats));
      const rawDur = ev.durationBeat ?? ev.durationBeats ?? 0.5;
      const durationBeat = Math.max(0.08, Math.min(rawDur, totalBeats - startBeat));
      const velocity = Math.max(
        0.18,
        Math.min(0.96, ev.velocity + velNoise * 0.085 * humanAmt)
      );

      const noteEvent = {
        midi: Math.max(0, Math.min(127, Math.round(ev.midi))),
        startBeat: Number(startBeat.toFixed(5)),
        durationBeat: Number(durationBeat.toFixed(5)),
        velocity: Number(velocity.toFixed(3)),
        role: ev.role === 'bass' ? 'bass' : 'chord',
      };

      allEvents.push(noteEvent);
      if (noteEvent.role === 'bass') {
        bassEvents.push(noteEvent);
      } else {
        chordEvents.push(noteEvent);
      }
    });
  });

  return { chordEvents, bassEvents, allEvents };
}

/**
 * Đổ toàn bộ nốt đệm tự động (Chords + Bass) thành danh sách nốt chuẩn Piano Roll để người dùng tinh chỉnh tay
 */
export function materializeAccompanimentToNotes({
  voicedChords = [],
  totalBars = 4,
  bpm = 84,
  chordStyle = 'rnb',
  drumPattern = 'lofi',
  humanize = 55,
}) {
  const { allEvents } = generateAccompanimentEvents({
    voicedChords,
    totalBars,
    bpm,
    chordStyle,
    drumPattern,
    humanize,
    useCustomChordNotes: false,
  });

  return allEvents.map((ev, idx) => {
    let m = Math.round(ev.midi);
    while (m < 36) m += 12;
    while (m > 84) m -= 12;
    return {
      id: `ch_${idx}_${ev.role}_${Math.round(ev.startBeat * 100)}_${m}`,
      midi: m,
      startBeat: Number(ev.startBeat.toFixed(4)),
      durationBeats: Number(Math.max(0.125, ev.durationBeat).toFixed(4)),
      velocity: Number((ev.velocity ?? 0.74).toFixed(3)),
      role: ev.role === 'bass' ? 'bass' : 'chord',
    };
  });
}

/**
 * Hàm thuần sinh toàn bộ sự kiện Trống cho cả vòng lặp (4 hoặc 8 ô) với chuẩn GM Drum Map:
 * Kick=36, Rimshot=37, Snare=38, Closed Hi-Hat=42, Open Hi-Hat=46.
 * Trả về mảng { midi, startBeat, durationBeat, velocity, drumType, openHat }.
 */
export function generateDrumEvents({
  totalBars = 4,
  bpm = 84,
  drumPattern = 'lofi',
  chordStyle = 'rnb',
  humanize = 55,
  customDrumGrid = null,
}) {
  if (!drumPattern || drumPattern === 'off') return [];

  const totalBeats = totalBars * 4;
  const clampedBpm = Math.max(40, Math.min(240, Number(bpm) || 84));
  const beatsPerSec = clampedBpm / 60;
  const humanAmt = Math.max(0, Math.min(100, Number(humanize) || 0)) / 100;
  const events = [];
  let seqIdx = 0;

  const add = (bar, beat, drumType, baseVel = 0.75, openHat = false) => {
    seqIdx += 1;
    const absBeat = bar * 4 + beat;
    let b = applySwingBeat(absBeat, totalBeats, chordStyle, drumPattern, humanize);

    // R&B / Lo-Fi lùi nhẹ Snare/Rim đồng bộ cùng 1 seed theo (bar, beat) để không bị flam 2 tiếng lệch nhau
    if (drumPattern === 'lofi' && (drumType === 'rim' || drumType === 'snare')) {
      b += 0.007 * humanAmt * beatsPerSec;
    }

    // Humanize tinh tế giữ chặt trục nhịp (Kick phách đầu bám khít grid, Snare/Rim dùng chung pocket seed)
    const isMetronome = drumType === 'clickAccent' || drumType === 'click';
    const beatBucket = Math.round(beat * 100);
    const seed =
      drumType === 'rim' || drumType === 'snare'
        ? (bar + 1) * 197 + beatBucket * 17
        : (bar + 1) * 197 + seqIdx * 41;
    let jitterBeats = 0;
    let velDelta = 0;
    if (!isMetronome && humanAmt > 0) {
      const maxDrumJitterSec =
        (drumType === 'hat' ? 0.004 : drumType === 'kick' ? (beat === 0 ? 0 : 0.0015) : 0.002) *
        humanAmt;
      jitterBeats = deterministicUnit(seed) * maxDrumJitterSec * beatsPerSec;
      if (b + jitterBeats < 0) jitterBeats = 0;
      velDelta = deterministicUnit((bar + 1) * 197 + seqIdx * 41 + 701) * 0.075 * humanAmt;
    }

    const startBeat = Math.max(0, Math.min(totalBeats - 0.04, b + jitterBeats));
    const defaultDur = openHat ? 0.35 : drumType === 'kick' || drumType === 'snare' ? 0.25 : 0.15;
    const durationBeat = Math.max(0.06, Math.min(defaultDur, totalBeats - startBeat));
    const velocity = Math.max(0.16, Math.min(0.98, baseVel + velDelta));

    let midi = GM_DRUM_NOTES.kick;
    if (drumType === 'kick') midi = GM_DRUM_NOTES.kick;
    else if (drumType === 'rim' || drumType === 'clickAccent' || drumType === 'click') midi = GM_DRUM_NOTES.rim;
    else if (drumType === 'snare') midi = GM_DRUM_NOTES.snare;
    else if (drumType === 'clap') midi = GM_DRUM_NOTES.clap;
    else if (drumType === 'crash') midi = GM_DRUM_NOTES.crash;
    else if (drumType === 'hat') midi = openHat ? GM_DRUM_NOTES.openHat : GM_DRUM_NOTES.closedHat;

    events.push({
      midi,
      startBeat: Number(startBeat.toFixed(5)),
      durationBeat: Number(durationBeat.toFixed(5)),
      velocity: Number(velocity.toFixed(3)),
      drumType,
      openHat: Boolean(openHat),
    });
  };

  for (let bar = 0; bar < totalBars; bar++) {
    if (drumPattern === 'metronome') {
      add(bar, 0, 'clickAccent', 0.90);
      add(bar, 1, 'click', 0.58);
      add(bar, 2, 'click', 0.58);
      add(bar, 3, 'click', 0.58);
    } else if (drumPattern === 'lofi') {
      // Kick ấm lơi nhịp
      add(bar, 0.0, 'kick', 0.88);
      if (bar % 2 === 1) add(bar, 1.75, 'kick', 0.45);
      add(bar, 2.5, 'kick', 0.78);
      // Rimshot + snare mềm ở phách 2 và 4
      add(bar, 1.0, 'rim', 0.72);
      add(bar, 1.0, 'snare', 0.40);
      add(bar, 3.0, 'rim', 0.76);
      add(bar, 3.0, 'snare', 0.45);
      // Hi-hat nhấp nhô tự nhiên
      for (let step = 0; step < 8; step++) {
        const vel = step % 2 === 0 ? 0.52 : 0.28;
        add(bar, step * 0.5, 'hat', vel, step === 7 && bar % 2 === 1);
      }
    } else if (drumPattern === 'pop') {
      // Pop năng động
      add(bar, 0.0, 'kick', 0.92);
      add(bar, 1.5, 'kick', 0.72);
      add(bar, 2.0, 'kick', 0.86);
      add(bar, 1.0, 'snare', 0.82);
      add(bar, 1.0, 'rim', 0.45);
      add(bar, 3.0, 'snare', 0.86);
      add(bar, 3.0, 'rim', 0.48);
      for (let step = 0; step < 8; step++) {
        const vel = step % 2 === 0 ? 0.58 : 0.34;
        add(bar, step * 0.5, 'hat', vel, step === 7);
      }
    } else if (drumPattern === 'ballad') {
      // Ballad tinh tế, thoáng cho giọng hát
      add(bar, 0.0, 'kick', 0.80);
      add(bar, 2.5, 'kick', 0.64);
      add(bar, 1.0, 'rim', 0.56);
      add(bar, 3.0, 'rim', 0.62);
      add(bar, 3.0, 'snare', 0.32);
      for (let step = 0; step < 8; step++) {
        const vel = step % 2 === 0 ? 0.34 : 0.20;
        add(bar, step * 0.5, 'hat', vel, false);
      }
    } else if (drumPattern === 'kpop_trap') {
      // K-Pop / YG Trap Stage: Kick 808 nặng uy lực + Clap/Snare layered + Hi-hat roll 1/16 & 1/32 + Crash/Fill chuyển ô
      const isTurnaround = bar === totalBars - 1 || bar % 4 === 3;
      if (bar % 4 === 0) add(bar, 0.0, 'crash', 0.84);

      add(bar, 0.0, 'kick', 0.95);
      if (bar % 2 === 1) add(bar, 0.75, 'kick', 0.72);
      add(bar, 1.5, 'kick', 0.88);
      if (bar % 2 === 0) add(bar, 2.5, 'kick', 0.84);
      if (isTurnaround) add(bar, 2.75, 'kick', 0.78);

      // Clap + Snare layer đánh bật trên sân khấu
      add(bar, 1.0, 'clap', 0.88);
      add(bar, 1.0, 'snare', 0.62);
      add(bar, 3.0, 'clap', 0.92);
      add(bar, 3.0, 'snare', 0.68);
      if (isTurnaround) {
        // Turnaround fill báo chuyển nhịp
        add(bar, 3.5, 'snare', 0.72);
        add(bar, 3.5, 'clap', 0.66);
        add(bar, 3.75, 'snare', 0.86);
        add(bar, 3.75, 'clap', 0.82);
      }

      // Hi-hat 1/8 + 1/16 & các cụm roll 1/32 đậm chất Trap K-Pop
      const rollBeats = [0.0, 0.5, 1.0, 1.5, 1.625, 1.75, 1.875, 2.0, 2.25, 2.5, 3.0, 3.25, 3.5];
      rollBeats.forEach((hb, idx) => {
        const isFastRoll = hb % 0.25 !== 0;
        add(bar, hb, 'hat', isFastRoll ? 0.36 + (idx % 2) * 0.14 : 0.48, false);
      });
      if (bar % 2 === 1) {
        add(bar, 3.625, 'hat', 0.42, false);
        add(bar, 3.75, 'hat', 0.50, false);
        add(bar, 3.8125, 'hat', 0.44, false);
        add(bar, 3.875, 'hat', 0.54, false);
      }
      add(bar, 2.75, 'hat', 0.56, !isTurnaround);
    } else if (drumPattern === 'stage_pop') {
      // US-UK Stage Pop: Đập Four-on-the-Floor / Driving Synth Pop + Open Hat phách nghịch + Clap lớn
      const isTurnaround = bar === totalBars - 1 || bar % 4 === 3;
      if (bar % 4 === 0) add(bar, 0.0, 'crash', 0.86);

      add(bar, 0.0, 'kick', 0.94);
      add(bar, 1.0, 'kick', 0.86);
      add(bar, 2.0, 'kick', 0.92);
      add(bar, 3.0, 'kick', 0.86);
      if (bar % 2 === 1) add(bar, 3.5, 'kick', 0.72);

      add(bar, 1.0, 'clap', 0.88);
      add(bar, 1.0, 'snare', 0.68);
      add(bar, 3.0, 'clap', 0.92);
      add(bar, 3.0, 'snare', 0.74);
      if (isTurnaround) {
        add(bar, 3.5, 'snare', 0.72);
        add(bar, 3.75, 'snare', 0.88);
        add(bar, 3.75, 'clap', 0.84);
      }

      for (let step = 0; step < 8; step++) {
        const isOffBeat = step % 2 === 1;
        add(bar, step * 0.5, 'hat', isOffBeat ? 0.62 : 0.34, isOffBeat);
      }
    } else if (drumPattern === 'alt_hiphop') {
      // G-Dragon / Alt Bounce: Hip-Hop x Punk-Pop đảo phách cá tính + Fill triplet cuối ô
      const isTurnaround = bar === totalBars - 1 || bar % 4 === 3;
      if (bar % 4 === 0) add(bar, 0.0, 'crash', 0.82);

      add(bar, 0.0, 'kick', 0.94);
      add(bar, 1.5, 'kick', 0.82);
      add(bar, 2.0, 'kick', 0.88);
      if (bar % 2 === 1) add(bar, 2.5, 'kick', 0.74);

      add(bar, 1.0, 'snare', 0.88);
      add(bar, 1.0, 'clap', 0.74);
      add(bar, 3.0, 'snare', 0.90);
      add(bar, 3.0, 'clap', 0.78);
      add(bar, 1.75, 'rim', 0.48);

      for (let step = 0; step < 8; step++) {
        const vel = step % 2 === 1 ? 0.58 : 0.38;
        add(bar, step * 0.5, 'hat', vel, step === 3 || (step === 7 && !isTurnaround));
      }
      if (isTurnaround) {
        add(bar, 3.5, 'snare', 0.68);
        add(bar, 3.6667, 'snare', 0.76);
        add(bar, 3.8333, 'snare', 0.88);
        add(bar, 3.8333, 'clap', 0.80);
      }
    } else if (
      (drumPattern === 'custom_seq' && customDrumGrid) ||
      drumPattern === 'afrobeats_bounce' ||
      drumPattern === 'vpop_afro_club' ||
      drumPattern === 'afro_rnb_chill'
    ) {
      // Lưới 16 bước (Step Sequencer hoặc 3 bộ groove Afrobeats / Dancehall đồng bộ)
      const activeGrid =
        drumPattern === 'custom_seq'
          ? customDrumGrid
          : getSeqPresetById(drumPattern)?.grid;
      if (activeGrid) {
        const laneDefs = [
          { key: 'kick', drumType: 'kick', openHat: false },
          { key: 'snare', drumType: 'snare', openHat: false },
          { key: 'clap', drumType: 'clap', openHat: false },
          { key: 'hat', drumType: 'hat', openHat: false },
          { key: 'openHat', drumType: 'hat', openHat: true },
          { key: 'perc', drumType: 'rim', openHat: false },
        ];
        const isAfroBounce = drumPattern === 'afrobeats_bounce';
        const isAfroClub = drumPattern === 'vpop_afro_club';
        const isAfroChill = drumPattern === 'afro_rnb_chill';

        for (let step = 0; step < 16; step++) {
          const beat = step * 0.25;
          laneDefs.forEach(({ key, drumType, openHat }) => {
            const arr = activeGrid[key];
            if (!Array.isArray(arr)) return;
            const val = arr[step] || 0;
            if (val <= 0) return;

            let vel = val >= 2 ? 0.94 : 0.72;
            if (isAfroBounce) {
              if ((key === 'snare' || key === 'clap') && val === 1) vel = 0.44;
              else if (key === 'hat') vel = val >= 2 ? 0.62 : step % 4 === 2 ? 0.42 : 0.50;
              else if (key === 'openHat') vel = 0.54;
              else if (key === 'perc') vel = val >= 2 ? 0.94 : 0.74;
            } else if (isAfroClub) {
              if (key === 'snare' && val === 1) vel = 0.48;
              else if (key === 'hat') vel = val >= 2 ? 0.64 : step % 2 === 1 ? 0.34 : 0.52;
              else if (key === 'openHat') vel = 0.56;
              else if (key === 'perc') vel = val >= 2 ? 0.94 : 0.74;
            } else if (isAfroChill) {
              if (key === 'snare' && val === 1) vel = 0.42;
              else if (key === 'hat') vel = step % 4 === 0 ? 0.46 : step % 2 === 1 ? 0.26 : 0.38;
              else if (key === 'openHat') vel = 0.48;
              else if (key === 'perc') vel = val >= 2 ? 0.80 : 0.64;
            }

            // Chỉ bước 1 (step === 0) khi Accent mới đánh Crash; các bước lệch phách khác đánh Afro Rimshot
            const type = key === 'perc' && step === 0 && val >= 2 && bar % 4 === 0 ? 'crash' : drumType;
            add(bar, beat, type, vel, openHat);
          });
        }
      }
    }
  }

  return events;
}

/**
 * Hàm thuần chuẩn hóa danh sách nốt Giai điệu MIDI từ bảng Piano Roll
 */
export function generateMelodyEvents({ melodyNotes = [], totalBars = 4, bpm = 84, humanize = 0 }) {
  const totalBeats = totalBars * 4;
  const clampedBpm = Math.max(40, Math.min(240, Number(bpm) || 84));
  const beatsPerSec = clampedBpm / 60;
  const humanAmt = Math.max(0, Math.min(100, Number(humanize) || 0)) / 100;
  const events = [];

  melodyNotes.forEach((note, idx) => {
    if (note.startBeat < 0 || note.startBeat >= totalBeats) return;
    const seed = (idx + 1) * 73 + note.midi * 13;
    let jitterBeats = humanAmt > 0 ? deterministicUnit(seed) * 0.004 * humanAmt * beatsPerSec : 0;
    if (note.startBeat + jitterBeats < 0) jitterBeats = 0;

    const startBeat = Math.max(0, Math.min(totalBeats - 0.04, note.startBeat + jitterBeats));
    const rawDur = note.durationBeat ?? note.durationBeats ?? 0.5;
    const durationBeat = Math.max(0.06, Math.min(rawDur, totalBeats - startBeat));
    const velocity = Math.max(0.2, Math.min(0.98, note.velocity ?? 0.82));

    events.push({
      midi: Math.max(0, Math.min(127, Math.round(note.midi))),
      startBeat: Number(startBeat.toFixed(5)),
      durationBeat: Number(durationBeat.toFixed(5)),
      velocity: Number(velocity.toFixed(3)),
    });
  });

  return events;
}

class AudioEngine {
  constructor() {
    this.initialized = false;
    this.isPlaying = false;
    this.isExporting = false;

    // Trạng thái nhạc hiện hành để dựng lại lịch phát
    this.state = {
      bpm: 84,
      totalBars: 4,
      humanize: 55,
      chordTimbre: 'rhodes',
      chordStyle: 'rnb',
      drumPattern: 'lofi',
      melodyTimbre: 'bell',
      voicedChords: [],
      melodyNotes: [],
      useCustomChordNotes: false,
      customChordNotes: [],
      customDrumGrid: null,
      mixer: {
        chords: { volume: 78, muted: false, solo: false },
        melody: { volume: 82, muted: false, solo: false },
        drums:  { volume: 68, muted: false, solo: false },
        vocal:  { volume: 75, muted: false, solo: false },
        vocal2: { volume: 72, muted: false, solo: false },
      },
    };

    // Nodes
    this.masterCeiling = null;
    this.masterPeakMeter = null;
    this.masterLimiter = null;
    this.masterComp = null;
    this.masterLoudnessGain = null;
    this.masterWarmFilter = null;
    this.masterEQ = null;
    this.masterBus = null;
    this.reverbSend = null;
    this.reverb = null;
    this.reverbReturn = null;
    this.chordChorus = null;

    this.channels = {};
    this.chordSynths = {};
    this.bassSynth = null;
    this.melodySynths = {};
    this.drums = {};
    this.countInSynth = null;
    this.trainerSynths = {};
    this.trainerTimbre = 'u4_felt';
    this._heldTrainerMidis = new Set();
    this._activeTrainerNotes = new Map();
    this._heldStudioMidis = new Set();
    this.trainerWrongSynth = null;
    this.trainerClickSynth = null;
    this.rhythmWoodSynth = null;

    // Thu nháp MIDI cũ (single track legacy)
    this.vocalPlayer = null;
    this.hasRawVocal = false;
    this._vocalObjectUrl = null;
    this._pendingVocalSource = null;
    this._muteVocalDuringRecord = false;
    this._recordingTrackMask = null;

    // 2 Kênh Thu âm Vocal Studio chuyên sâu (Lead + Backing/Ad-lib) kèm kệ hiệu ứng thời gian thực
    this.vocalTracks = {
      lead: this._makeEmptyVocalTrack('lead', 'vocal'),
      backing: this._makeEmptyVocalTrack('backing', 'vocal2'),
    };

    // Tone.Part & scheduled event IDs
    this.chordPart = null;
    this.melodyPart = null;
    this.drumPart = null;
    this.vocalEventId = null;

    // Chống trùng timestamp & khóa bật tắt Playback
    this._lastTriggerTime = this._createTriggerMap();
    this._playStartPromise = null;
    this._readyPromise = null;
    this._contextConfigured = false;
    this._lastScheduledBpm = null;
    this._countInTimers = [];
    this._countInCancelled = false;
    this._loopEndCallbackId = null;

    // Reference Track (chỉ phát nghe đối chiếu khi sửa Beat, KHÔNG bao giờ đưa vào renderBeatOffline/exportMIDI)
    this.refAudioBuffer = null;
    this.refConfig = { enabled: false, volume: 0.45, offsetMs: 0 };
    this._refSource = null;
    this._refGainNode = null;
    this._refLoopEventId = null;
    this._skipNextLoopRefRestart = false;
  }

  _createTriggerMap() {
    return {
      chord: -1,
      bass: -1,
      melody: -1,
      trainer: -1,
      kick: -1,
      kickClick: -1,
      snare: -1,
      clap: -1,
      clapTail: -1,
      crash: -1,
      rim: -1,
      rimClick: -1,
      hat: -1,
      click: -1,
      rhythmWood: -1,
    };
  }

  isAudioRunning() {
    if (typeof window === 'undefined' || typeof window.Tone === 'undefined') return false;
    const ctx = getToneContext(window.Tone);
    return Boolean(ctx && ctx.state === 'running');
  }

  _configurePreferredContext() {
    if (this.initialized || this._contextConfigured || typeof window === 'undefined' || typeof window.Tone === 'undefined') {
      return;
    }
    const Tone = window.Tone;
    this._contextConfigured = true;
    try {
      if (typeof Tone.Context === 'function' && typeof Tone.setContext === 'function') {
        Tone.setContext(
          new Tone.Context({
            latencyHint: 'interactive',
            lookAhead: 0,
            updateInterval: 0.01,
          }),
          true
        );
      }
      const ctx = getToneContext(Tone);
      if (ctx) {
        ctx.lookAhead = 0;
        ctx.updateInterval = 0.01;
      }
    } catch (err) {
      console.warn('[HEVOS STUDIO Interactive AudioContext]', err);
    }
  }

  /**
   * Kích hoạt & mở khóa Web Audio đồng bộ ngay bên trong thao tác chạm (chống câm iOS/Android)
   */
  unlockSync() {
    if (typeof window === 'undefined' || typeof window.Tone === 'undefined') return false;
    this._configurePreferredContext();
    const Tone = window.Tone;
    const ctx = getToneContext(Tone);
    if (ctx) {
      try {
        ctx.lookAhead = 0;
        ctx.updateInterval = 0.01;
      } catch (_) {}
    }
    const rawCtx = (ctx && ctx.rawContext) || ctx;

    try {
      if (typeof Tone.start === 'function') {
        const res = Tone.start();
        if (res && typeof res.catch === 'function') res.catch(() => {});
      }
    } catch (_) {}

    if (ctx && ctx.state !== 'running') {
      try {
        if (typeof ctx.resume === 'function') {
          const p = ctx.resume();
          if (p && typeof p.catch === 'function') p.catch(() => {});
        }
      } catch (_) {}

      if (rawCtx && rawCtx !== ctx) {
        try {
          if (typeof rawCtx.resume === 'function') {
            const rp = rawCtx.resume();
            if (rp && typeof rp.catch === 'function') rp.catch(() => {});
          }
        } catch (_) {}
      }

      if (rawCtx && typeof rawCtx.createBuffer === 'function' && rawCtx.destination) {
        try {
          const silentBuf = rawCtx.createBuffer(1, 1, rawCtx.sampleRate || 44100);
          const src = rawCtx.createBufferSource();
          src.buffer = silentBuf;
          src.connect(rawCtx.destination);
          src.start(0);
        } catch (_) {}
      }
    }

    return Boolean(ctx && ctx.state === 'running');
  }

  /**
   * Mở khóa Web Audio Context an toàn (không bao giờ treo deadlock nếu trình duyệt chặn autoplay, có timeout 900ms)
   */
  async ensureReady() {
    if (this._readyPromise) return this._readyPromise;
    this._readyPromise = (async () => {
      if (typeof window.Tone === 'undefined') {
        throw new Error('Không tìm thấy thư viện Tone.js. Vui lòng kiểm tra kết nối mạng.');
      }
      const Tone = window.Tone;

      this._configurePreferredContext();
      this.unlockSync();

      const ctx = getToneContext(Tone);
      if (ctx && ctx.state !== 'running') {
        const timeoutPromise = new Promise((resolve) => setTimeout(resolve, 900));
        const resumeTasks = [
          Promise.resolve()
            .then(() => (typeof Tone.start === 'function' ? Tone.start() : undefined))
            .catch(() => {}),
        ];
        if (typeof ctx.resume === 'function') {
          resumeTasks.push(
            Promise.resolve()
              .then(() => ctx.resume())
              .catch(() => {})
          );
        }
        if (ctx.rawContext && typeof ctx.rawContext.resume === 'function' && ctx.rawContext !== ctx) {
          resumeTasks.push(
            Promise.resolve()
              .then(() => ctx.rawContext.resume())
              .catch(() => {})
          );
        }
        await Promise.race([Promise.allSettled(resumeTasks), timeoutPromise]);
      }

      try {
        const activeCtx = getToneContext(Tone);
        if (activeCtx) {
          activeCtx.lookAhead = 0;
          activeCtx.updateInterval = 0.01;
        }
        const dest = getToneDestination(Tone);
        if (dest) {
          dest.mute = false;
        }
      } catch (_) {}

      if (!this.initialized) {
        this._initGraph();
      }
    })();

    try {
      return await this._readyPromise;
    } finally {
      this._readyPromise = null;
    }
  }

  _initGraph() {
    const Tone = window.Tone;
    const transport = getToneTransport(Tone);
    if (transport) {
      try {
        transport.PPQ = 480;
      } catch (_) {}
    }

    // Chuỗi Master phòng thu chống rè nốt cao & méo đỉnh sóng:
    // MasterBus -> EQ3 -> Warm Low-Pass Filter (4800Hz, -12dB/oct, Q=0.7) -> Gain (0 dB / 1.0) -> Compressor (-18 dB / 2.2:1 / 25ms / 250ms) -> Limiter (-2.5 dBFS) -> Destination
    this.masterCeiling = null;
    this.masterLimiter = new Tone.Limiter(-2.5).toDestination();
    this.masterPeakMeter = new Tone.Meter({ normalRange: false, smoothing: 0.12 });
    this.masterLimiter.connect(this.masterPeakMeter);

    this.masterComp = new Tone.Compressor({
      threshold: -18,
      ratio: 2.2,
      knee: 12,
      attack: 0.005,
      release: 0.25,
    }).connect(this.masterLimiter);
    this.masterLoudnessGain = new Tone.Gain(1.0).connect(this.masterComp);
    this.masterWarmFilter = new Tone.Filter({
      type: 'lowpass',
      frequency: 5400,
      rolloff: -12,
      Q: 0.7,
    }).connect(this.masterLoudnessGain);
    this.masterEQ = new Tone.EQ3({
      low: 0.5,
      mid: 0,
      high: -1.0,
      lowFrequency: 180,
      highFrequency: 4200,
    }).connect(this.masterWarmFilter);
    this.masterBus = new Tone.Gain(1.0).connect(this.masterEQ);

    // Reverb chung song song (preDelay = 0ms cho phản hồi tức thì, headroom sạch)
    this.reverbSend = new Tone.Gain(1);
    this.reverb = new Tone.Reverb({ decay: 1.85, preDelay: 0, wet: 1 });
    this.reverbReturn = new Tone.Gain(0.24).connect(this.masterBus);
    this.reverbSend.connect(this.reverb);
    this.reverb.connect(this.reverbReturn);

    // Chorus ấm nhẹ cho đàn đệm
    this.chordChorus = new Tone.Chorus({
      frequency: 1.25,
      delayTime: 3.2,
      depth: 0.30,
      wet: 0.25,
    }).start();

    // 5 Kênh Mixer độc lập giữ headroom tổng gọn gàng (-6 dBFS an toàn)
    this.channels = {
      chords: new Tone.Gain(0.85).connect(this.masterBus),
      melody: new Tone.Gain(0.85).connect(this.masterBus),
      drums:  new Tone.Gain(0.85).connect(this.masterBus),
      vocal:  new Tone.Gain(0.90).connect(this.masterBus),
      vocal2: new Tone.Gain(0.90).connect(this.masterBus),
    };

    // Đồng hồ đo mức tín hiệu từng kênh (Post-fader Level Meters)
    this.channelMeters = {
      chords: new Tone.Meter({ normalRange: true, smoothing: 0.78 }),
      melody: new Tone.Meter({ normalRange: true, smoothing: 0.78 }),
      drums:  new Tone.Meter({ normalRange: true, smoothing: 0.78 }),
      vocal:  new Tone.Meter({ normalRange: true, smoothing: 0.78 }),
      vocal2: new Tone.Meter({ normalRange: true, smoothing: 0.78 }),
    };
    Object.keys(this.channels).forEach((key) => {
      this.channels[key].connect(this.channelMeters[key]);
    });

    // Nối Chorus vào kênh hợp âm một lần duy nhất
    this.chordChorus.connect(this.channels.chords);

    // Bộ lọc làm ấm cho kênh Ngân nga MIDI cũ
    this.vocalHPF = new Tone.Filter(95, 'highpass');
    this.vocalComp = new Tone.Compressor(-18, 3);
    this.vocalReverbSend = new Tone.Gain(0.16);
    this.vocalHPF.connect(this.vocalComp);
    this.vocalComp.connect(this.channels.vocal);
    this.vocalComp.connect(this.vocalReverbSend);
    this.vocalReverbSend.connect(this.reverbSend);

    // Kệ hiệu ứng Vocal Studio sẽ được dựng lười (lazy) khi có giọng thu để giảm tải CPU/AudioThread

    // Bộ trống tổng hợp sắc nét
    this._initDrums();

    // Tiếng gõ đếm vào (Count-in) đi thẳng ra masterBus để luôn nghe rõ kể cả khi tắt trống
    this.countInSynth = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.002, decay: 0.045, sustain: 0, release: 0.03 },
      volume: -10,
    }).connect(this.masterBus);

    // Nối động cơ Piano cơ thu thật (Single Tone.Sampler ./assets/samples/piano/) vào Master & Kênh Hợp âm
    pianoEngine.init(Tone, {
      trainerDest: this.masterBus,
      studioDest: this.channels.chords,
    });
    pianoEngine.preload();

    // Khởi tạo sẵn 2 tiếng mặc định
    if (!this._isSampledChordTimbre(this.state.chordTimbre)) {
      this._getChordSynth(this.state.chordTimbre);
    }
    this._getMelodySynth(this.state.melodyTimbre);
    this._ensureTrainerSynths();

    this.applyMixer(this.state.mixer);
    this.initialized = true;

    // Chỉ nạp Vocal khi đã có file thu chờ sẵn (giữ DSP rảnh hoàn toàn lúc làm Beat)
    ['lead', 'backing'].forEach((tid) => {
      const t = this.vocalTracks[tid];
      if (t.pendingBlob) {
        const blob = t.pendingBlob;
        const off = t.syncOffsetMs;
        t.pendingBlob = null;
        this.setVocalTrackAudio(tid, blob, off).catch(() => {});
      }
    });
  }

  _ensureVocalTrackChain(trackId) {
    const track = this.vocalTracks[trackId];
    if (!track || !this.initialized) return null;
    if (!track.chain) {
      const destChannel = this.channels[track.mixerKey] || this.channels.vocal;
      track.chain = this._createVocalChain(destChannel);
      if (track.pendingFx) {
        const fx = track.pendingFx;
        this.updateVocalTrackFx(trackId, fx);
      }
    }
    return track.chain;
  }

  _makeEmptyVocalTrack(id, mixerKey) {
    return {
      id,
      mixerKey,
      player: null,
      objectUrl: null,
      eventId: null,
      syncOffsetMs: 0,
      hasAudio: false,
      chain: null,
      pendingBlob: null,
      pendingFx: null,
      loadSeq: 0,
    };
  }

  /**
   * Tạo kệ hiệu ứng Tone.js riêng cho mỗi kênh Vocal:
   * Player -> Gate -> HPF/LPF -> EQ3 -> Compressor -> Warm Dist -> PitchShift -> Chorus -> Panner -> Channel + (Reverb & Delay Send)
   */
  _createVocalChain(destChannel) {
    const Tone = window.Tone;
    const input = new Tone.Gain(1);
    const gate = new Tone.Gate({ threshold: -100, smoothing: 0.05 });
    const hpf = new Tone.Filter(90, 'highpass');
    const lpf = new Tone.Filter(18000, 'lowpass');
    const eq = new Tone.EQ3({
      low: 0,
      mid: 0,
      high: 0,
      lowFrequency: 220,
      highFrequency: 4500,
    });
    const comp = new Tone.Compressor({
      threshold: -18,
      ratio: 3.5,
      attack: 0.008,
      release: 0.14,
    });
    const dist = new Tone.Distortion({ distortion: 0.28, wet: 0 });
    const pitch = new Tone.PitchShift({ pitch: 0, windowSize: 0.08, delayTime: 0, wet: 0 });
    const chorus = new Tone.Chorus({
      frequency: 1.35,
      delayTime: 3.4,
      depth: 0.35,
      wet: 0,
    }).start();
    const panner = new Tone.Panner(0);

    // Song song Reverb & Delay (Dry luôn phát ngay kể cả khi Reverb đang dựng Impulse Response)
    const reverbSend = new Tone.Gain(0.14);
    const reverb = new Tone.Reverb({ decay: 1.5, preDelay: 0.015, wet: 1 });
    const delaySend = new Tone.Gain(0);
    const delay = new Tone.FeedbackDelay({ delayTime: 0.35, feedback: 0.3, wet: 1 });

    input.connect(gate);
    gate.connect(hpf);
    hpf.connect(lpf);
    lpf.connect(eq);
    eq.connect(comp);
    comp.connect(dist);
    dist.connect(pitch);
    pitch.connect(chorus);
    chorus.connect(panner);
    panner.connect(destChannel);

    panner.connect(reverbSend);
    reverbSend.connect(reverb);
    reverb.connect(destChannel);

    panner.connect(delaySend);
    delaySend.connect(delay);
    delay.connect(destChannel);

    return {
      input,
      gate,
      hpf,
      lpf,
      eq,
      comp,
      dist,
      pitch,
      chorus,
      panner,
      reverbSend,
      reverb,
      delaySend,
      delay,
      lastDecay: 1.5,
      delayDiv: '8n',
    };
  }

  _ensureTrainerSynths() {
    if (this.trainerWrongSynth && this.trainerClickSynth && this.rhythmWoodSynth) return;
    const Tone = window.Tone;
    if (!Tone || !this.masterBus) return;

    if (!this.trainerWrongSynth) {
      this.trainerWrongSynth = new Tone.Synth({
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.008, decay: 0.09, sustain: 0, release: 0.08 },
        volume: -10,
      }).connect(this.masterBus);
    }

    if (!this.trainerClickSynth) {
      this.trainerClickSynth = new Tone.Synth({
        oscillator: { type: 'sine' },
        envelope: { attack: 0.004, decay: 0.03, sustain: 0, release: 0.04 },
        volume: -10,
      }).connect(this.masterBus);
    }

    if (!this.rhythmWoodSynth) {
      this.rhythmWoodSynth = new Tone.MembraneSynth({
        pitchDecay: 0.012,
        octaves: 2.5,
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.001, decay: 0.042, sustain: 0, release: 0.015 },
        volume: -9,
      }).connect(this.masterBus);
    }
  }

  _isSampledTrainerTimbre(timbreId) {
    return timbreId === 'u4_felt' || timbreId === 'grand_sampled' || timbreId === 'grand';
  }

  _isSampledChordTimbre(timbreId) {
    return timbreId === 'u4_felt' || timbreId === 'grand_sampled';
  }

  setPianoParams(params) {
    pianoEngine.setParams(params);
  }

  getPianoParams() {
    return pianoEngine.getParams();
  }

  setPianoPedalState(pedals) {
    pianoEngine.setPedalState(pedals);
  }

  triggerDamperReleaseNoise() {
    pianoEngine.triggerDamperReleaseNoise();
  }

  getPianoEngineStatus() {
    return pianoEngine.getStatus();
  }

  subscribePianoStatus(cb) {
    return pianoEngine.subscribeStatus(cb);
  }

  getHardwareLatencyInfo() {
    const Tone = typeof window !== 'undefined' ? window.Tone : null;
    const ctx = Tone ? getToneContext(Tone) : null;
    const rawCtx = (ctx && ctx.rawContext) || ctx;
    const baseLat = rawCtx && Number.isFinite(rawCtx.baseLatency) ? rawCtx.baseLatency : 0.01;
    const outLat =
      rawCtx && Number.isFinite(rawCtx.outputLatency) && rawCtx.outputLatency > 0
        ? rawCtx.outputLatency
        : 0.01;
    const totalMs = Math.max(2, Math.round((baseLat + outLat) * 1000));
    const latencyHint = (ctx && ctx.latencyHint) || (rawCtx && rawCtx.latencyHint) || 'interactive';
    const lookAhead = ctx && typeof ctx.lookAhead === 'number' ? ctx.lookAhead : 0;
    const updateInterval = ctx && typeof ctx.updateInterval === 'number' ? ctx.updateInterval : 0.01;
    return {
      totalMs,
      baseLatencyMs: Math.round(baseLat * 1000),
      outputLatencyMs: Math.round(outLat * 1000),
      latencyHint,
      lookAhead,
      updateInterval,
    };
  }

  setPianoMidiHeldCheck(fn) {
    pianoEngine.setIsMidiHeldCheck(fn);
  }

  triggerLiveSampledNoteOn(midi, velocity = 0.82, timbreId = null) {
    const useTimbre = timbreId || this.trainerTimbre || 'u4_felt';
    if (!this.initialized || !this._isSampledTrainerTimbre(useTimbre) || !pianoEngine.isLoaded()) {
      return false;
    }
    this.unlockSync();
    const rounded = Math.max(21, Math.min(108, Math.round(midi)));
    const vel = Number.isFinite(velocity) ? Math.max(0.08, Math.min(0.95, velocity)) : 0.82;
    this._heldTrainerMidis.add(rounded);
    pianoEngine.setFeltMode(useTimbre !== 'grand_sampled' && useTimbre !== 'grand');
    const ok = pianoEngine.triggerLiveNoteOn(rounded, vel);
    if (ok) {
      this._activeTrainerNotes.set(rounded, useTimbre);
    }
    return ok;
  }

  triggerLiveSampledNoteOff(midi) {
    if (!this.initialized || !pianoEngine.isLoaded()) return false;
    const rounded = Math.max(21, Math.min(108, Math.round(midi)));
    this._heldTrainerMidis.delete(rounded);
    const timbre = this._activeTrainerNotes.get(rounded) || this.trainerTimbre || 'u4_felt';
    if (!this._isSampledTrainerTimbre(timbre)) return false;
    this._activeTrainerNotes.delete(rounded);
    pianoEngine.triggerLiveNoteOff(rounded);
    return true;
  }

  triggerLiveSampledReleaseMany(midis = []) {
    if (!this.initialized || !pianoEngine.isLoaded() || !Array.isArray(midis) || midis.length === 0) {
      return false;
    }
    const sampledToRelease = [];
    midis.forEach((raw) => {
      if (!Number.isFinite(raw)) return;
      const rounded = Math.max(21, Math.min(108, Math.round(raw)));
      this._heldTrainerMidis.delete(rounded);
      const timbre = this._activeTrainerNotes.get(rounded) || this.trainerTimbre || 'u4_felt';
      if (this._isSampledTrainerTimbre(timbre)) {
        this._activeTrainerNotes.delete(rounded);
        sampledToRelease.push(rounded);
      }
    });
    if (sampledToRelease.length === 0) return false;
    pianoEngine.triggerLiveReleaseMany(sampledToRelease);
    return true;
  }

  ensurePianoLoaded() {
    if (typeof window !== 'undefined' && window.Tone) {
      this._configurePreferredContext();
      if (this.initialized) {
        pianoEngine.init(window.Tone, {
          trainerDest: this.masterBus,
          studioDest: this.channels.chords,
        });
      } else {
        pianoEngine.Tone = window.Tone;
      }
      return pianoEngine.preload();
    }
    return Promise.resolve(false);
  }

  _getTrainerSynth(timbreId = null) {
    const Tone = window.Tone;
    const key = timbreId === 'rhodes' || timbreId === 'pad' ? timbreId : timbreId === 'grand_sampled' || timbreId === 'grand' ? 'grand_sampled' : 'u4_felt';
    if (key === 'u4_felt' || key === 'grand_sampled') {
      if (Tone && this.masterBus) {
        pianoEngine.init(Tone, {
          trainerDest: this.masterBus,
          studioDest: this.channels?.chords || null,
        });
      }
      return null;
    }
    if (this.trainerSynths[key]) return this.trainerSynths[key];
    if (!Tone || !this.masterBus) return null;

    let synth;
    let filter;
    const revSend = new Tone.Gain(key === 'pad' ? 0.30 : 0.20).connect(this.reverbSend);

    if (key === 'rhodes') {
      filter = new Tone.Filter(2500, 'lowpass');
      synth = new Tone.PolySynth(Tone.FMSynth, {
        volume: -13,
        harmonicity: 2,
        modulationIndex: 1.35,
        oscillator: { type: 'sine' },
        envelope: { attack: 0.015, decay: 1.35, sustain: 0.28, release: 0.60 },
        modulation: { type: 'sine' },
        modulationEnvelope: { attack: 0.015, decay: 0.38, sustain: 0.06, release: 0.35 },
      });
      synth.connect(filter);
      filter.connect(this.masterBus);
      filter.connect(revSend);
    } else {
      filter = new Tone.Filter(1550, 'lowpass');
      synth = new Tone.PolySynth(Tone.Synth, {
        volume: -13,
        oscillator: { type: 'fatsawtooth', count: 2, spread: 16 },
        envelope: { attack: 0.14, decay: 0.70, sustain: 0.65, release: 0.68 },
      });
      synth.connect(filter);
      filter.connect(this.masterBus);
      filter.connect(revSend);
    }

    synth.maxPolyphony = 12;
    this.trainerSynths[key] = synth;
    return synth;
  }

  setTrainerTimbre(timbreId) {
    const key =
      timbreId === 'rhodes' || timbreId === 'pad'
        ? timbreId
        : timbreId === 'grand_sampled' || timbreId === 'grand'
          ? 'grand_sampled'
          : 'u4_felt';
    this.trainerTimbre = key;
    if (key === 'u4_felt') {
      pianoEngine.setFeltMode(true);
    } else if (key === 'grand_sampled') {
      pianoEngine.setFeltMode(false);
    }
    if (this.initialized) {
      this._getTrainerSynth(key);
    }
  }

  _initDrums() {
    const Tone = window.Tone;
    const drumBus = this.channels.drums;

    // Bộ trống giữ headroom sạch (-9.5..-14 dB), Kick 808 gọn chắc cho nhịp 102–106 BPM
    const kick = new Tone.MembraneSynth({
      pitchDecay: 0.036,
      octaves: 5.5,
      oscillator: { type: 'sine' },
      envelope: { attack: 0.002, decay: 0.21, sustain: 0.008, release: 0.11 },
      volume: -9.5,
    }).connect(drumBus);

    const kickClick = new Tone.MembraneSynth({
      pitchDecay: 0.010,
      octaves: 2.2,
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.001, decay: 0.018, sustain: 0, release: 0.012 },
      volume: -11.5,
    }).connect(drumBus);

    // Snare noise (lọc bandpass gọn)
    const snareFilter = new Tone.Filter({ type: 'bandpass', frequency: 1900, Q: 0.9 }).connect(drumBus);
    const snareNoise = new Tone.NoiseSynth({
      noise: { type: 'pink' },
      envelope: { attack: 0.003, decay: 0.14, sustain: 0, release: 0.05 },
      volume: -10,
    }).connect(snareFilter);
    snareFilter.connect(new Tone.Gain(0.18).connect(this.reverbSend));

    // Clap sân khấu 2 lớp (1350Hz + đuôi 1650Hz vang nhẹ)
    const clapFilter = new Tone.Filter({ type: 'bandpass', frequency: 1400, Q: 1.1 }).connect(drumBus);
    const clap = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.003, decay: 0.065, sustain: 0, release: 0.04 },
      volume: -10,
    }).connect(clapFilter);
    const clapTailFilter = new Tone.Filter({ type: 'bandpass', frequency: 1750, Q: 0.85 }).connect(drumBus);
    const clapTail = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.004, decay: 0.13, sustain: 0, release: 0.06 },
      volume: -12,
    }).connect(clapTailFilter);
    clapTailFilter.connect(new Tone.Gain(0.24).connect(this.reverbSend));

    // Afro Rimshot / Cross-stick gỗ khô, giòn, rõ vùng 1.2 kHz – 1.9 kHz, đuôi ngắn ~45ms
    const rimFilter = new Tone.Filter({ type: 'bandpass', frequency: 1550, Q: 3.0 }).connect(drumBus);
    const rim = new Tone.Synth({
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.001, decay: 0.034, sustain: 0, release: 0.011 },
      volume: -8.5,
    }).connect(rimFilter);

    const rimClickFilter = new Tone.Filter({ type: 'bandpass', frequency: 1750, Q: 2.4 }).connect(drumBus);
    const rimClick = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.001, decay: 0.022, sustain: 0, release: 0.010 },
      volume: -11.5,
    }).connect(rimClickFilter);

    // Hi-hat mượt (white noise lọc highpass, không bị chói gắt)
    const hatFilter = new Tone.Filter({ type: 'highpass', frequency: 7200 }).connect(drumBus);
    const hat = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.002, decay: 0.042, sustain: 0, release: 0.02 },
      volume: -14,
    }).connect(hatFilter);

    // Crash cymbal mở đầu đoạn drop sân khấu
    const crashFilter = new Tone.Filter({ type: 'highpass', frequency: 4800 }).connect(drumBus);
    const crash = new Tone.NoiseSynth({
      noise: { type: 'white' },
      envelope: { attack: 0.005, decay: 0.55, sustain: 0, release: 0.25 },
      volume: -14,
    }).connect(crashFilter);
    crashFilter.connect(new Tone.Gain(0.28).connect(this.reverbSend));

    // Metronome click đi qua kênh trống
    const click = new Tone.Synth({
      oscillator: { type: 'sine' },
      envelope: { attack: 0.003, decay: 0.04, sustain: 0, release: 0.02 },
      volume: -10,
    }).connect(drumBus);

    this.drums = { kick, kickClick, snareNoise, clap, clapTail, rim, rimClick, hat, crash, click };
  }

  _getBassSynth() {
    const Tone = window.Tone;
    if (this.bassSynth) return this.bassSynth;

    const eq = new Tone.EQ3({
      low: 2.2,
      mid: -1.0,
      high: -6,
      lowFrequency: 140,
      highFrequency: 1200,
    });
    const filter = new Tone.Filter(460, 'lowpass');
    const synth = new Tone.PolySynth(Tone.Synth, {
      volume: -10,
      oscillator: { type: 'triangle' },
      envelope: { attack: 0.015, decay: 0.68, sustain: 0.36, release: 0.35 },
    });
    synth.maxPolyphony = 12;
    synth.connect(eq);
    eq.connect(filter);
    filter.connect(this.channels.chords);

    this.bassSynth = synth;
    return synth;
  }

  _getChordSynth(timbreId) {
    const Tone = window.Tone;
    if (this.chordSynths[timbreId]) return this.chordSynths[timbreId];

    let synth;
    let filter;
    const revSend = new Tone.Gain(0.22).connect(this.reverbSend);

    if (timbreId === 'dark_brass') {
      // Dark Synth Brass (YG / K-Pop / US-UK Stage): Fatsawtooth dày uy lực, nới ADSR chống nổ
      const punchEq = new Tone.EQ3({
        low: 2.0,
        mid: 1.5,
        high: -2.0,
        lowFrequency: 210,
        highFrequency: 3400,
      });
      const chorusSend = new Tone.Gain(0.20).connect(this.chordChorus);
      filter = new Tone.Filter(1950, 'lowpass');
      synth = new Tone.PolySynth(Tone.Synth, {
        volume: -13,
        oscillator: { type: 'fatsawtooth', count: 2, spread: 18 },
        envelope: { attack: 0.015, decay: 0.48, sustain: 0.48, release: 0.35 },
      });
      revSend.gain.value = 0.22;
      synth.connect(punchEq);
      punchEq.connect(filter);
      filter.connect(this.channels.chords);
      filter.connect(chorusSend);
      filter.connect(revSend);
    } else if (timbreId === 'stage_pluck') {
      // Stage Pluck / Lead (G-Dragon / Trap Soul)
      const chorusSend = new Tone.Gain(0.18).connect(this.chordChorus);
      filter = new Tone.Filter(2850, 'lowpass');
      synth = new Tone.PolySynth(Tone.Synth, {
        volume: -13,
        oscillator: { type: 'fatsawtooth', count: 2, spread: 11 },
        envelope: { attack: 0.015, decay: 0.34, sustain: 0.08, release: 0.35 },
      });
      revSend.gain.value = 0.24;
      synth.connect(filter);
      filter.connect(this.channels.chords);
      filter.connect(chorusSend);
      filter.connect(revSend);
    } else if (timbreId === 'modern_piano') {
      // Piano Pop Hiện Đại Trầm Ấm
      const warmEq = new Tone.EQ3({
        low: 2.8,
        mid: 0.5,
        high: -3.5,
        lowFrequency: 230,
        highFrequency: 2800,
      });
      const chorusSend = new Tone.Gain(0.16).connect(this.chordChorus);
      filter = new Tone.Filter(1650, 'lowpass');
      synth = new Tone.PolySynth(Tone.Synth, {
        volume: -13,
        oscillator: {
          type: 'custom',
          partials: [1, 0.56, 0.22, 0.08, 0.025, 0.008],
        },
        envelope: { attack: 0.015, decay: 1.55, sustain: 0.20, release: 0.68 },
      });
      revSend.gain.value = 0.28;
      synth.connect(warmEq);
      warmEq.connect(filter);
      filter.connect(this.channels.chords);
      filter.connect(chorusSend);
      filter.connect(revSend);
    } else if (timbreId === 'piano') {
      filter = new Tone.Filter(2600, 'lowpass');
      synth = new Tone.PolySynth(Tone.Synth, {
        volume: -13,
        oscillator: {
          type: 'custom',
          partials: [1, 0.45, 0.22, 0.10, 0.045, 0.018],
        },
        envelope: { attack: 0.015, decay: 1.45, sustain: 0.16, release: 0.65 },
      });
      revSend.gain.value = 0.26;
      synth.connect(filter);
      filter.connect(this.channels.chords);
      filter.connect(revSend);
    } else if (timbreId === 'pad') {
      filter = new Tone.Filter(1450, 'lowpass');
      synth = new Tone.PolySynth(Tone.Synth, {
        volume: -13,
        oscillator: { type: 'fatsawtooth', count: 3, spread: 22 },
        envelope: { attack: 0.22, decay: 0.8, sustain: 0.62, release: 0.70 },
      });
      revSend.gain.value = 0.36;
      synth.connect(filter);
      filter.connect(this.chordChorus);
      filter.connect(revSend);
    } else if (timbreId === 'guitar') {
      filter = new Tone.Filter(3200, 'lowpass');
      synth = new Tone.PolySynth(Tone.Synth, {
        volume: -13,
        oscillator: {
          type: 'custom',
          partials: [1, 0.68, 0.44, 0.28, 0.16, 0.08, 0.035],
        },
        envelope: { attack: 0.015, decay: 0.85, sustain: 0.04, release: 0.45 },
      });
      revSend.gain.value = 0.20;
      synth.connect(filter);
      filter.connect(this.channels.chords);
      filter.connect(revSend);
    } else {
      // Mặc định: Warm Rhodes / Electric Piano (-13 dB headroom sạch)
      filter = new Tone.Filter(2600, 'lowpass');
      synth = new Tone.PolySynth(Tone.FMSynth, {
        volume: -13,
        harmonicity: 2,
        modulationIndex: 1.4,
        oscillator: { type: 'sine' },
        envelope: { attack: 0.015, decay: 1.35, sustain: 0.24, release: 0.62 },
        modulation: { type: 'sine' },
        modulationEnvelope: { attack: 0.015, decay: 0.40, sustain: 0.05, release: 0.35 },
      });
      revSend.gain.value = 0.24;
      synth.connect(filter);
      filter.connect(this.chordChorus);
      filter.connect(revSend);
    }

    synth.maxPolyphony = 12;
    this.chordSynths[timbreId] = synth;
    return synth;
  }

  _getMelodySynth(timbreId) {
    const Tone = window.Tone;
    if (this.melodySynths[timbreId]) return this.melodySynths[timbreId];

    let synth;
    let filter;
    const revSend = new Tone.Gain(0.26).connect(this.reverbSend);

    if (timbreId === 'lead') {
      filter = new Tone.Filter(2350, 'lowpass');
      synth = new Tone.PolySynth(Tone.Synth, {
        volume: -13,
        oscillator: { type: 'fatsawtooth', count: 2, spread: 14 },
        envelope: { attack: 0.020, decay: 0.32, sustain: 0.56, release: 0.35 },
      });
      revSend.gain.value = 0.24;
    } else if (timbreId === 'flute') {
      filter = new Tone.Filter(2900, 'lowpass');
      synth = new Tone.PolySynth(Tone.Synth, {
        volume: -13,
        oscillator: { type: 'custom', partials: [1, 0.26, 0.09, 0.03] },
        envelope: { attack: 0.055, decay: 0.28, sustain: 0.68, release: 0.50 },
      });
      revSend.gain.value = 0.34;
    } else if (timbreId === 'ep') {
      filter = new Tone.Filter(3500, 'lowpass');
      synth = new Tone.PolySynth(Tone.FMSynth, {
        volume: -13,
        harmonicity: 2,
        modulationIndex: 2.0,
        oscillator: { type: 'sine' },
        envelope: { attack: 0.015, decay: 1.0, sustain: 0.22, release: 0.65 },
        modulation: { type: 'sine' },
        modulationEnvelope: { attack: 0.015, decay: 0.28, sustain: 0.05, release: 0.35 },
      });
      revSend.gain.value = 0.24;
    } else {
      // Mặc định: Chuông êm / Pluck (-13 dB headroom sạch)
      filter = new Tone.Filter(3600, 'lowpass');
      synth = new Tone.PolySynth(Tone.FMSynth, {
        volume: -13,
        harmonicity: 3,
        modulationIndex: 1.4,
        oscillator: { type: 'sine' },
        envelope: { attack: 0.015, decay: 0.85, sustain: 0.12, release: 0.60 },
        modulation: { type: 'triangle' },
        modulationEnvelope: { attack: 0.015, decay: 0.22, sustain: 0.02, release: 0.35 },
      });
      revSend.gain.value = 0.28;
    }

    synth.connect(filter);
    filter.connect(this.channels.melody);
    filter.connect(revSend);
    synth.maxPolyphony = 12;
    this.melodySynths[timbreId] = synth;
    return synth;
  }

  /**
   * Cập nhật âm lượng, Mute và Solo cho Mixer (giữ tổng hợp âm gọn gàng dưới -6 dBFS & không rè)
   */
  applyMixer(mixer) {
    this.state.mixer = JSON.parse(JSON.stringify(mixer));
    if (!this.initialized) return;

    for (const [key, ch] of Object.entries(mixer)) {
      const node = this.channels[key];
      if (!node || !ch) continue;
      const isAudible = isMixerChannelAudible(mixer, key);
      const rawVol = Number.isFinite(Number(ch.volume)) ? Number(ch.volume) : 75;
      const norm = Math.max(0, Math.min(100, rawVol)) / 100;
      const scale = key === 'vocal' || key === 'vocal2' ? 0.90 : 0.85;
      const gain = isAudible ? Math.pow(norm, 1.55) * scale : 0;
      if (Number.isFinite(gain)) {
        node.gain.rampTo(gain, 0.03);
      }
    }
  }

  /**
   * Cập nhật dữ liệu bài nhạc và xây dựng lại toàn bộ lịch phát sạch sẽ
   */
  updateConfig(partial) {
    const prevChordTimbre = this.state.chordTimbre;
    const prevMelodyTimbre = this.state.melodyTimbre;
    Object.assign(this.state, partial);

    if (!this.initialized) return;

    // Ngắt tiếng synth cũ nếu người dùng đổi chất tiếng
    if (prevChordTimbre !== this.state.chordTimbre) {
      if (this._isSampledChordTimbre(prevChordTimbre)) {
        pianoEngine.releaseStudioAll();
      } else if (this.chordSynths[prevChordTimbre]) {
        this.chordSynths[prevChordTimbre].releaseAll();
      }
    }
    if (this._isSampledChordTimbre(this.state.chordTimbre)) {
      pianoEngine.preload();
    }
    if (prevMelodyTimbre !== this.state.melodyTimbre && this.melodySynths[prevMelodyTimbre]) {
      this.melodySynths[prevMelodyTimbre].releaseAll();
    }

    this.rebuildSchedule();
  }

  /**
   * Gắn bản thu giọng mộc (Blob WAV từ PCM hoặc AudioBuffer) vào kênh Giọng thu nháp
   */
  async setRawVocalBuffer(source) {
    if (this.vocalPlayer) {
      try {
        this.vocalPlayer.stop();
        this.vocalPlayer.dispose();
      } catch (_) {}
      this.vocalPlayer = null;
    }
    if (this._vocalObjectUrl) {
      try { URL.revokeObjectURL(this._vocalObjectUrl); } catch (_) {}
      this._vocalObjectUrl = null;
    }

    const blobOrBuffer = source && source.wavBlob instanceof Blob ? source.wavBlob : source;
    this.hasRawVocal = Boolean(blobOrBuffer);
    if (!blobOrBuffer || !this.initialized) {
      this._pendingVocalSource = blobOrBuffer || null;
      return;
    }

    const Tone = window.Tone;
    let toneBuf;
    if (blobOrBuffer instanceof Blob) {
      const url = URL.createObjectURL(blobOrBuffer);
      this._vocalObjectUrl = url;
      toneBuf = new Tone.ToneAudioBuffer();
      try {
        await toneBuf.load(url);
      } catch (_) {
        const arrBuf = await blobOrBuffer.arrayBuffer();
        const decoded = await getToneContext(Tone).decodeAudioData(arrBuf);
        toneBuf = new Tone.ToneAudioBuffer(decoded);
      }
    } else {
      toneBuf = new Tone.ToneAudioBuffer(blobOrBuffer);
    }

    this.vocalPlayer = new Tone.Player(toneBuf).connect(this.vocalHPF);
    this._pendingVocalSource = null;

    if (this.initialized) {
      this.rebuildSchedule();
    }
  }

  _rampParam(param, val, dur = 0.025) {
    if (param == null || !Number.isFinite(val)) return;
    const safeDur = Number.isFinite(dur) ? Math.max(0.005, dur) : 0.025;
    if (typeof param.rampTo === 'function') {
      param.rampTo(val, safeDur);
    } else if ('value' in param) {
      param.value = val;
    }
  }

  /**
   * Nạp hoặc xóa bản thu Vocal Studio cho từng kênh ('lead' | 'backing')
   */
  async setVocalTrackAudio(trackId, blobOrBuffer, syncOffsetMs = 0) {
    const track = this.vocalTracks[trackId];
    if (!track) return;

    track.loadSeq += 1;
    const mySeq = track.loadSeq;

    // Tránh phát đè giữa bản thu nháp MIDI cũ và kênh Giọng chính Vocal Studio
    if (trackId === 'lead' && blobOrBuffer) {
      if (this.vocalPlayer) {
        try {
          this.vocalPlayer.stop();
          this.vocalPlayer.dispose();
        } catch (_) {}
        this.vocalPlayer = null;
      }
      this._pendingVocalSource = null;
      this.hasRawVocal = false;
    }

    if (track.player) {
      try {
        track.player.stop();
        track.player.dispose();
      } catch (_) {}
      track.player = null;
    }
    if (track.objectUrl) {
      try { URL.revokeObjectURL(track.objectUrl); } catch (_) {}
      track.objectUrl = null;
    }

    const source = blobOrBuffer && blobOrBuffer.wavBlob instanceof Blob ? blobOrBuffer.wavBlob : blobOrBuffer;
    track.syncOffsetMs = Number(syncOffsetMs) || 0;

    if (!source) {
      track.hasAudio = false;
      track.pendingBlob = null;
      if (this.initialized) this.rebuildSchedule();
      return;
    }

    track.hasAudio = true;
    if (!this.initialized) {
      track.pendingBlob = source;
      return;
    }
    const chain = this._ensureVocalTrackChain(trackId);
    if (!chain) {
      track.pendingBlob = source;
      return;
    }

    const Tone = window.Tone;
    let toneBuf;
    let createdUrl = null;

    if (source instanceof Blob) {
      createdUrl = URL.createObjectURL(source);
      toneBuf = new Tone.ToneAudioBuffer();
      try {
        await toneBuf.load(createdUrl);
      } catch (_) {
        const arrBuf = await source.arrayBuffer();
        const decoded = await getToneContext(Tone).decodeAudioData(arrBuf);
        toneBuf = new Tone.ToneAudioBuffer(decoded);
      }
    } else {
      toneBuf = new Tone.ToneAudioBuffer(source);
    }

    // Nếu trong lúc giải mã bất đồng bộ đã có bản mới hơn thay thế -> hủy bản cũ
    if (track.loadSeq !== mySeq) {
      if (createdUrl) {
        try { URL.revokeObjectURL(createdUrl); } catch (_) {}
      }
      try { toneBuf.dispose(); } catch (_) {}
      return;
    }

    track.objectUrl = createdUrl;
    track.player = new Tone.Player(toneBuf).connect(chain.input);
    track.pendingBlob = null;

    if (this.initialized) {
      this.rebuildSchedule();
    }
  }

  /**
   * Cập nhật độ bù trễ thời gian thực (-250ms .. +250ms) cho kênh Vocal
   */
  setVocalTrackSyncOffset(trackId, syncOffsetMs) {
    const track = this.vocalTracks[trackId];
    if (!track) return;
    track.syncOffsetMs = Math.max(-250, Math.min(250, Number(syncOffsetMs) || 0));
    if (this.initialized && track.player && track.player.loaded) {
      this.rebuildSchedule();
    }
  }

  clearVocalTrack(trackId) {
    return this.setVocalTrackAudio(trackId, null, 0);
  }

  /**
   * Cập nhật thông số hiệu ứng phòng thu (Gate, EQ, Comp, Pitch, Reverb, Delay, Pan) thời gian thực
   */
  updateVocalTrackFx(trackId, fx) {
    const track = this.vocalTracks[trackId];
    if (!track || !fx) return;
    track.pendingFx = { ...fx };

    if (!this.initialized) return;
    if (!track.chain && !track.hasAudio && !track.player) return;
    const chain = this._ensureVocalTrackChain(trackId);
    if (!chain) return;

    try {
      const gateThresh = Number(fx.gate ?? -60);
      chain.gate.threshold = gateThresh <= -59 ? -100 : gateThresh;

      this._rampParam(chain.hpf.frequency, Math.max(20, Math.min(2000, Number(fx.hpf ?? 90))));
      this._rampParam(chain.lpf.frequency, Math.max(800, Math.min(20000, Number(fx.lpf ?? 18000))));

      this._rampParam(chain.eq.low, Number(fx.eqLow ?? 0));
      this._rampParam(chain.eq.mid, Number(fx.eqMid ?? 0));
      this._rampParam(chain.eq.high, Number(fx.eqHigh ?? 0));

      const compPct = Math.max(0, Math.min(100, Number(fx.comp ?? 35)));
      this._rampParam(chain.comp.threshold, -8 - (compPct / 100) * 24);
      this._rampParam(chain.comp.ratio, 1.5 + (compPct / 100) * 5.5);

      const distPct = Math.max(0, Math.min(100, Number(fx.dist ?? 0)));
      this._rampParam(chain.dist.wet, distPct / 100);

      const pitchSemis = Math.max(-12, Math.min(12, Number(fx.pitch ?? 0)));
      if (Math.abs(pitchSemis) < 0.05) {
        chain.pitch.pitch = 0;
        this._rampParam(chain.pitch.wet, 0);
      } else {
        chain.pitch.pitch = pitchSemis;
        this._rampParam(chain.pitch.wet, 1);
      }

      const chorusPct = Math.max(0, Math.min(100, Number(fx.chorus ?? 0)));
      this._rampParam(chain.chorus.wet, chorusPct / 100);

      const panVal = Math.max(-1, Math.min(1, Number(fx.pan ?? 0) / 100));
      this._rampParam(chain.panner.pan, panVal);

      const revMix = Math.max(0, Math.min(100, Number(fx.reverbMix ?? 18)));
      this._rampParam(chain.reverbSend.gain, (revMix / 100) * 0.85, 0.03);

      const revDecay = Math.max(0.4, Math.min(6.0, Number(fx.reverbDecay ?? 1.5)));
      if (Math.abs(revDecay - chain.lastDecay) > 0.04) {
        chain.lastDecay = revDecay;
        chain.reverb.decay = revDecay;
      }

      chain.delayDiv = fx.delayDiv || '8n';
      this._syncVocalDelayTimes();
      const delMix = Math.max(0, Math.min(100, Number(fx.delayMix ?? 0)));
      this._rampParam(chain.delaySend.gain, (delMix / 100) * 0.72, 0.03);
    } catch (err) {
      console.warn('[HEVOS STUDIO Vocal FX]', err);
    }
  }

  _syncVocalDelayTimes() {
    if (!this.initialized) return;
    const beatSec = 60 / Math.max(40, Math.min(240, Number(this.state.bpm) || 84));
    ['lead', 'backing'].forEach((tid) => {
      const chain = this.vocalTracks[tid].chain;
      if (!chain) return;
      const div = chain.delayDiv || '8n';
      const sec = div === '4n' ? beatSec : div === '8n.' ? beatSec * 0.75 : beatSec * 0.5;
      this._rampParam(chain.delay.delayTime, Math.max(0.05, Math.min(1.0, sec)), 0.03);
    });
  }

  _resetTriggerTimes() {
    this._lastTriggerTime = this._createTriggerMap();
  }

  _nextSafeTime(key, rawTime) {
    const Tone = window.Tone;
    const ctx = getToneContext(Tone);
    // Dùng ctx.immediate() (thời gian phần cứng thực) thay vì ctx.now() (= currentTime + lookAhead),
    // tránh ép mọi sự kiện Transport dồn vào chu kỳ wake-up thô 75–125ms của worker gây lệch nhịp lúc nhanh lúc chậm
    const immediateNow =
      ctx && typeof ctx.immediate === 'function'
        ? ctx.immediate()
        : ctx && ctx.rawContext && Number.isFinite(ctx.rawContext.currentTime)
          ? ctx.rawContext.currentTime
          : 0;
    const floorImmediate = Number.isFinite(immediateNow) ? immediateNow + 0.002 : 0.002;
    const baseTime = Number.isFinite(rawTime) ? rawTime : floorImmediate;
    let prev = this._lastTriggerTime[key];
    if (!Number.isFinite(prev) || prev > floorImmediate + 4.0) {
      prev = floorImmediate - 0.001;
    }
    const safeTime = Math.max(baseTime, floorImmediate, prev + 0.0005);
    this._lastTriggerTime[key] = safeTime;
    return safeTime;
  }

  _releaseAllSynths() {
    pianoEngine.releaseStudioAll();
    if (this.bassSynth) {
      try {
        this.bassSynth.releaseAll();
      } catch (_) {}
    }
    Object.values(this.chordSynths).forEach((s) => {
      try {
        s.releaseAll();
      } catch (_) {}
    });
    Object.values(this.melodySynths).forEach((s) => {
      try {
        s.releaseAll();
      } catch (_) {}
    });
    this._resetTriggerTimes();
  }

  _clearParts() {
    const transport = getToneTransport(window.Tone);
    if (this.chordPart) {
      try { this.chordPart.stop(); this.chordPart.dispose(); } catch (_) {}
      this.chordPart = null;
    }
    if (this.melodyPart) {
      try { this.melodyPart.stop(); this.melodyPart.dispose(); } catch (_) {}
      this.melodyPart = null;
    }
    if (this.drumPart) {
      try { this.drumPart.stop(); this.drumPart.dispose(); } catch (_) {}
      this.drumPart = null;
    }
    if (this.vocalEventId !== null) {
      try { transport.clear(this.vocalEventId); } catch (_) {}
      this.vocalEventId = null;
    }
    ['lead', 'backing'].forEach((tid) => {
      const tr = this.vocalTracks[tid];
      if (tr && tr.eventId !== null) {
        try { transport.clear(tr.eventId); } catch (_) {}
        tr.eventId = null;
      }
    });
    if (this._loopEndCallbackId !== null) {
      try { transport.clear(this._loopEndCallbackId); } catch (_) {}
      this._loopEndCallbackId = null;
    }
    if (this._refLoopEventId !== null) {
      try { transport.clear(this._refLoopEventId); } catch (_) {}
      this._refLoopEventId = null;
    }
    transport.cancel(0);
    this._releaseAllSynths();
  }

  /**
   * Hủy sự kiện cũ và lập lịch lại toàn bộ bằng Ticks chuẩn PPQ = 480:
   * Giữ nhịp chính xác tuyệt đối theo đồng hồ phần cứng AudioContext, chống trùng timestamp & bảo vệ NaN
   */
  rebuildSchedule() {
    if (!this.initialized) return;
    const Tone = window.Tone;
    const ctx = getToneContext(Tone);
    const transport = getToneTransport(Tone);

    // Nếu có vocal source chờ từ trước lúc init
    if (this._pendingVocalSource && !this.vocalPlayer) {
      const pending = this._pendingVocalSource;
      this._pendingVocalSource = null;
      this.setRawVocalBuffer(pending).catch(() => {});
    }

    const rawBpm = Number(this.state.bpm);
    const bpm = Number.isFinite(rawBpm) ? Math.max(40, Math.min(240, rawBpm)) : 84;
    const totalBars = Math.max(4, Math.min(64, Math.round(Number(this.state.totalBars) || 4)));
    const rawHumanize = Number(this.state.humanize);
    const humanize = Number.isFinite(rawHumanize) ? Math.max(0, Math.min(100, rawHumanize)) : 55;
    const {
      chordStyle,
      chordTimbre,
      melodyTimbre,
      drumPattern,
      voicedChords,
      melodyNotes,
      useCustomChordNotes,
      customChordNotes,
    } = this.state;

    const beatSec = 60 / bpm;
    const totalBeats = totalBars * 4;
    const loopDurationSec = totalBeats * beatSec;
    if (!Number.isFinite(loopDurationSec) || loopDurationSec <= 0) return;

    const ppq = Math.max(192, Number(transport.PPQ) || 480);
    const totalTicks = Math.round(totalBeats * ppq);
    const wasStarted = transport.state === 'started';

    this._clearParts();

    // Đặt BPM ngay tại tick 0 khi dừng (tránh sót đoạn 120 BPM ở 0..lookAhead), hoặc cập nhật mượt tại immediate() khi đang phát
    if (!wasStarted) {
      try {
        transport.bpm.cancelScheduledValues(0);
        transport.bpm.setValueAtTime(bpm, 0);
      } catch (_) {
        transport.bpm.value = bpm;
      }
    } else if (this._lastScheduledBpm !== bpm) {
      const immediateSec =
        ctx && typeof ctx.immediate === 'function' ? ctx.immediate() : getToneNow(Tone);
      try {
        transport.bpm.setValueAtTime(bpm, Math.max(0, immediateSec));
      } catch (_) {
        transport.bpm.value = bpm;
      }
    }
    this._lastScheduledBpm = bpm;

    transport.loop = true;
    transport.loopStart = 0;
    transport.loopEnd = `${totalTicks}i`;

    this._syncVocalDelayTimes();

    // Chuẩn hóa danh sách sự kiện theo Ticks (giữ nguyên mốc phách chuẩn, chỉ tách +1 tick cho nốt trùng trên cùng synth)
    const toTickEvents = (rawEvents, singleKeyFn = null) => {
      rawEvents.sort((a, b) => a.tick - b.tick);
      if (singleKeyFn) {
        const lastTickByKey = new Map();
        return rawEvents.map((item) => {
          const k = singleKeyFn(item.val);
          let tk = Math.max(0, Math.min(totalTicks - 4, item.tick));
          const prev = lastTickByKey.get(k);
          if (prev !== undefined && tk <= prev) {
            tk = Math.min(totalTicks - 2, prev + 1);
          }
          lastTickByKey.set(k, tk);
          return [`${tk}i`, item.val];
        });
      }
      // Đối với PolySynth: giữ nhiều nốt cùng hợp âm bắn đúng tick beat, _nextSafeTime sẽ tự rải +0.5ms ở AudioContext
      return rawEvents.map((item) => [
        `${Math.max(0, Math.min(totalTicks - 2, item.tick))}i`,
        item.val,
      ]);
    };

    // --- 1. Lập lịch Hợp âm & Bass (tách riêng Warm Bass cho role='bass' và Chord Synth / Sampled Piano cho tay phải) ---
    const useSampledStudioChord = this._isSampledChordTimbre(chordTimbre);
    const chordSynth = useSampledStudioChord ? null : this._getChordSynth(chordTimbre);
    if (useSampledStudioChord) {
      pianoEngine.init(Tone, { trainerDest: this.masterBus, studioDest: this.channels.chords });
      pianoEngine.preload();
    }
    const bassSynth = this._getBassSynth();
    const { allEvents: accEvents } = generateAccompanimentEvents({
      voicedChords,
      totalBars,
      bpm,
      chordStyle,
      drumPattern,
      humanize,
      useCustomChordNotes: Boolean(useCustomChordNotes),
      customChordNotes: customChordNotes || null,
    });

    const chordPartEvents = toTickEvents(
      accEvents
        .filter((ev) => Number.isFinite(ev.startBeat) && Number.isFinite(ev.midi))
        .map((ev) => ({
          tick: Math.round(Math.max(0, Math.min(totalBeats - 0.02, ev.startBeat)) * ppq),
          val: {
            midi: Math.max(24, Math.min(108, Math.round(ev.midi))),
            role: ev.role === 'bass' ? 'bass' : 'chord',
            durSec: Number.isFinite(ev.durationBeat)
              ? Math.max(0.05, Math.min(4.0, ev.durationBeat * beatSec))
              : 0.4,
            vel: Number.isFinite(ev.velocity)
              ? Math.max(0.08, Math.min(0.92, ev.velocity))
              : 0.65,
          },
        }))
    );

    this.chordPart = new Tone.Part((time, val) => {
      if (!Number.isFinite(time) || !val || !Number.isFinite(val.midi)) return;
      const isBass = val.role === 'bass';
      const safeTime = this._nextSafeTime(isBass ? 'bass' : 'chord', time);
      const dur = Number.isFinite(val.durSec) ? Math.max(0.04, Math.min(4.0, val.durSec)) : 0.4;
      const vel = Number.isFinite(val.vel) ? Math.max(0.05, Math.min(0.92, val.vel)) : 0.65;
      try {
        if (isBass) {
          bassSynth.triggerAttackRelease(midiToToneNote(val.midi), dur, safeTime, vel);
        } else if (useSampledStudioChord) {
          pianoEngine.triggerStudioChordNote(val.midi, dur, safeTime, vel, chordTimbre);
        } else {
          chordSynth.triggerAttackRelease(midiToToneNote(val.midi), dur, safeTime, vel);
        }
      } catch (_) {}
    }, chordPartEvents);
    this.chordPart.start(0);

    // --- 2. Lập lịch Giai điệu MIDI (Piano Roll) ---
    const melodySynth = this._getMelodySynth(melodyTimbre);
    const melEvents = generateMelodyEvents({
      melodyNotes,
      totalBars,
      bpm,
      humanize,
    });
    const melodyPartEvents = toTickEvents(
      melEvents
        .filter((ev) => Number.isFinite(ev.startBeat) && Number.isFinite(ev.midi))
        .map((ev) => ({
          tick: Math.round(Math.max(0, Math.min(totalBeats - 0.02, ev.startBeat)) * ppq),
          val: {
            midi: Math.max(24, Math.min(108, Math.round(ev.midi))),
            durSec: Number.isFinite(ev.durationBeat)
              ? Math.max(0.05, Math.min(4.0, ev.durationBeat * beatSec))
              : 0.3,
            vel: Number.isFinite(ev.velocity)
              ? Math.max(0.08, Math.min(0.92, ev.velocity))
              : 0.72,
          },
        }))
    );

    this.melodyPart = new Tone.Part((time, val) => {
      if (!Number.isFinite(time) || !val || !Number.isFinite(val.midi)) return;
      const safeTime = this._nextSafeTime('melody', time);
      const dur = Number.isFinite(val.durSec) ? Math.max(0.04, Math.min(4.0, val.durSec)) : 0.3;
      const vel = Number.isFinite(val.vel) ? Math.max(0.05, Math.min(0.92, val.vel)) : 0.72;
      try {
        melodySynth.triggerAttackRelease(midiToToneNote(val.midi), dur, safeTime, vel);
      } catch (_) {}
    }, melodyPartEvents);
    this.melodyPart.start(0);

    // --- 3. Lập lịch Nhịp trống (dùng chung nguồn sinh thuần với bộ xuất MIDI) ---
    if (drumPattern !== 'off') {
      const drumEvents = generateDrumEvents({
        totalBars,
        bpm,
        drumPattern,
        chordStyle,
        humanize,
        customDrumGrid: this.state.customDrumGrid,
      });
      const drumPartEvents = toTickEvents(
        drumEvents
          .filter((ev) => Number.isFinite(ev.startBeat))
          .map((ev) => ({
            tick: Math.round(Math.max(0, Math.min(totalBeats - 0.02, ev.startBeat)) * ppq),
            val: {
              type: ev.drumType,
              vel: Number.isFinite(ev.velocity)
                ? Math.max(0.08, Math.min(0.92, ev.velocity))
                : 0.7,
              openHat: Boolean(ev.openHat),
            },
          })),
        (v) => v.type
      );
      this.drumPart = new Tone.Part((time, ev) => {
        if (!Number.isFinite(time) || !ev) return;
        this._triggerDrum(ev.type, time, ev.vel, ev.openHat);
      }, drumPartEvents);
      this.drumPart.start(0);
    }

    // --- 4. Lập lịch 2 Kênh Giọng Hát Vocal Studio (hỗ trợ Sync Offset -250..+250ms & Overdub) ---
    ['lead', 'backing'].forEach((tid) => {
      this._scheduleVocalTrackPlayer(this.vocalTracks[tid], loopDurationSec);
    });

    // Kênh Giọng thu nháp Ngân nga -> MIDI (chỉ phát khi chưa có Track Giọng chính từ Vocal Studio)
    if (
      !this._muteVocalDuringRecord &&
      this._recordingTrackMask !== 'all' &&
      !this.vocalTracks.lead.hasAudio &&
      this.vocalPlayer &&
      this.vocalPlayer.loaded
    ) {
      this.vocalEventId = transport.schedule((time) => {
        try {
          this.vocalPlayer.stop(time);
          this.vocalPlayer.start(time, 0, loopDurationSec);
        } catch (_) {}
      }, 0);
    }

    // Đồng bộ Reference Audio đối chiếu khi vòng lặp quay về đầu ô 1 (tick 0)
    this._refLoopEventId = transport.schedule((time) => {
      if (this._skipNextLoopRefRestart) {
        this._skipNextLoopRefRestart = false;
        return;
      }
      if (this.isPlaying && !this.isExporting && this.refConfig.enabled && this.refAudioBuffer) {
        this._startReferenceAtTransport(0, 0, time);
      }
    }, 0);
  }

  _scheduleVocalTrackPlayer(track, loopDurationSec) {
    if (!track || !track.player || !track.player.loaded) return;
    const Tone = window.Tone;
    const transport = getToneTransport(Tone);

    try {
      track.player.stop();
    } catch (_) {}

    const isMasked =
      this._recordingTrackMask === 'all' ||
      this._recordingTrackMask === track.id ||
      (this._muteVocalDuringRecord && !this._recordingTrackMask && track.id === 'lead');
    if (isMasked) return;

    const offsetSec = (track.syncOffsetMs || 0) / 1000;
    const bufDur = track.player.buffer ? track.player.buffer.duration : loopDurationSec;

    if (offsetSec < 0) {
      const absOff = Math.min(Math.max(0, bufDur - 0.05), Math.abs(offsetSec));
      const playDur = Math.max(0.05, Math.min(loopDurationSec, bufDur - absOff));
      track.eventId = transport.schedule((time) => {
        try {
          track.player.stop(time);
          track.player.start(time, absOff, playDur);
        } catch (_) {}
      }, 0);

      if (this.isPlaying && transport.state === 'started') {
        const curLoopSec = ((transport.seconds % loopDurationSec) + loopDurationSec) % loopDurationSec;
        const bufOffset = absOff + curLoopSec;
        const rem = Math.min(loopDurationSec - curLoopSec, bufDur - bufOffset);
        if (rem > 0.04) {
          try {
            track.player.start(getToneNow(Tone) + 0.02, bufOffset, rem);
          } catch (_) {}
        }
      }
    } else {
      const startSec = Math.min(Math.max(0, loopDurationSec - 0.05), offsetSec);
      const playDur = Math.max(0.05, Math.min(loopDurationSec - startSec, bufDur));
      track.eventId = transport.schedule((time) => {
        try {
          track.player.stop(time);
          track.player.start(time, 0, playDur);
        } catch (_) {}
      }, startSec);

      if (this.isPlaying && transport.state === 'started') {
        const curLoopSec = ((transport.seconds % loopDurationSec) + loopDurationSec) % loopDurationSec;
        if (curLoopSec >= startSec) {
          const bufOffset = curLoopSec - startSec;
          const rem = Math.min(loopDurationSec - curLoopSec, bufDur - bufOffset);
          if (rem > 0.04) {
            try {
              track.player.start(getToneNow(Tone) + 0.02, bufOffset, rem);
            } catch (_) {}
          }
        }
      }
    }
  }

  _triggerDrum(type, time, vel, openHat = false) {
    if (!Number.isFinite(time)) return;
    const safeVel = Number.isFinite(vel) ? Math.max(0.05, Math.min(0.92, vel)) : 0.65;

    try {
      if (type === 'kick') {
        const kt = this._nextSafeTime('kick', time);
        this.drums.kick.triggerAttackRelease('C1', 0.11, kt, safeVel);
        if (this.drums.kickClick) {
          this.drums.kickClick.triggerAttackRelease(
            'A3',
            0.018,
            this._nextSafeTime('kickClick', time),
            Math.min(0.92, safeVel * 0.72)
          );
        }
      } else if (type === 'snare') {
        this.drums.snareNoise.triggerAttackRelease(0.08, this._nextSafeTime('snare', time), safeVel);
      } else if (type === 'clap') {
        if (this.drums.clap) {
          this.drums.clap.triggerAttackRelease(0.05, this._nextSafeTime('clap', time), safeVel);
        }
        if (this.drums.clapTail) {
          this.drums.clapTail.triggerAttackRelease(0.11, this._nextSafeTime('clapTail', time + 0.013), safeVel * 0.85);
        }
      } else if (type === 'crash') {
        if (this.drums.crash) {
          this.drums.crash.triggerAttackRelease(0.45, this._nextSafeTime('crash', time), safeVel * 0.72);
        }
      } else if (type === 'rim') {
        const isAccent = safeVel >= 0.85;
        this.drums.rim.triggerAttackRelease(
          isAccent ? 'G#6' : 'F#6',
          0.038,
          this._nextSafeTime('rim', time),
          safeVel
        );
        if (this.drums.rimClick) {
          this.drums.rimClick.triggerAttackRelease(
            0.022,
            this._nextSafeTime('rimClick', time),
            Math.min(0.95, safeVel * (isAccent ? 0.92 : 0.65))
          );
        }
      } else if (type === 'hat') {
        this.drums.hat.envelope.decay = openHat ? 0.16 : 0.042;
        this.drums.hat.triggerAttackRelease(openHat ? 0.16 : 0.04, this._nextSafeTime('hat', time), safeVel);
      } else if (type === 'clickAccent') {
        this.drums.click.triggerAttackRelease('C6', 0.03, this._nextSafeTime('click', time), safeVel);
      } else if (type === 'click') {
        this.drums.click.triggerAttackRelease('G5', 0.03, this._nextSafeTime('click', time), safeVel);
      }
    } catch (_) {}
  }

  /**
   * Nghe thử ngay 1 nốt giai điệu (khi chạm vào Piano Roll hoặc bàn phím dọc)
   */
  async auditionMelodyNote(midi, duration = 0.28) {
    if (!Number.isFinite(midi)) return;
    this.unlockSync();
    await this.ensureReady();
    const synth = this._getMelodySynth(this.state.melodyTimbre);
    const dur = Number.isFinite(duration) ? Math.max(0.05, duration) : 0.28;
    const t = this._nextSafeTime('melody', getToneNow(window.Tone) + 0.005);
    try {
      synth.triggerAttackRelease(midiToToneNote(Math.round(midi)), dur, t, 0.78);
    } catch (_) {}
  }

  /**
   * Nghe thử ngay 1 nốt hợp âm hoặc bass khi sửa trên làn Chords Piano Roll
   */
  async auditionChordNote(midi, role = 'chord', duration = 0.48) {
    if (!Number.isFinite(midi)) return;
    this.unlockSync();
    await this.ensureReady();
    const isBass = role === 'bass' || (role !== 'chord' && midi < 52);
    const dur = Number.isFinite(duration) ? Math.max(0.08, duration) : 0.48;
    const t = this._nextSafeTime(isBass ? 'bass' : 'chord', getToneNow(window.Tone) + 0.005);
    try {
      if (isBass) {
        this._getBassSynth().triggerAttackRelease(midiToToneNote(Math.round(midi)), dur, t, 0.78);
      } else if (this._isSampledChordTimbre(this.state.chordTimbre)) {
        pianoEngine.triggerStudioChordNote(Math.round(midi), dur, t, 0.72, this.state.chordTimbre);
      } else {
        this._getChordSynth(this.state.chordTimbre).triggerAttackRelease(
          midiToToneNote(Math.round(midi)),
          dur,
          t,
          0.72
        );
      }
    } catch (_) {}
  }

  /**
   * Gắn bản nhạc gốc đối chiếu (chỉ phát live khi chỉnh sửa Beat, tuyệt đối KHÔNG vào renderBeatOffline/MIDI)
   */
  setReferenceAudioBuffer(audioBuffer) {
    this._stopReferenceSource();
    this.refAudioBuffer =
      audioBuffer && typeof audioBuffer.getChannelData === 'function' ? audioBuffer : null;
  }

  setReferenceConfig(partial = {}) {
    if (partial.enabled !== undefined) {
      this.refConfig.enabled = Boolean(partial.enabled);
    }
    if (partial.volume !== undefined && Number.isFinite(Number(partial.volume))) {
      this.refConfig.volume = Math.max(0, Math.min(1, Number(partial.volume)));
    }
    if (partial.offsetMs !== undefined && Number.isFinite(Number(partial.offsetMs))) {
      this.refConfig.offsetMs = Math.max(-2000, Math.min(2000, Math.round(Number(partial.offsetMs))));
    }

    const Tone = typeof window !== 'undefined' ? window.Tone : null;
    const ctx = Tone ? getToneContext(Tone) : null;
    const rawCtx = (ctx && ctx.rawContext) || ctx;
    if (this._refGainNode && rawCtx && Number.isFinite(rawCtx.currentTime)) {
      const targetGain = this.refConfig.enabled && !this.isExporting ? this.refConfig.volume : 0;
      try {
        this._refGainNode.gain.setTargetAtTime(targetGain, rawCtx.currentTime, 0.015);
      } catch (_) {
        this._refGainNode.gain.value = targetGain;
      }
    }

    if (this.initialized && this.isPlaying && !this.isExporting) {
      if (!this.refConfig.enabled || !this.refAudioBuffer) {
        this._stopReferenceSource();
      } else {
        const beatSec = 60 / Math.max(40, Math.min(240, Number(this.state.bpm) || 84));
        const curBeat = this.getCurrentBeat();
        this._startReferenceAtTransport(curBeat * beatSec, 0.02);
      }
    }
  }

  getReferenceState() {
    return {
      hasBuffer: Boolean(this.refAudioBuffer),
      enabled: Boolean(this.refConfig.enabled),
      volume: this.refConfig.volume,
      offsetMs: this.refConfig.offsetMs,
      durationSec: this.refAudioBuffer ? this.refAudioBuffer.duration : 0,
    };
  }

  _stopReferenceSource() {
    if (this._refSource) {
      try { this._refSource.stop(); } catch (_) {}
      try { this._refSource.disconnect(); } catch (_) {}
      this._refSource = null;
    }
  }

  _startReferenceAtTransport(transportSec = 0, startDelaySec = 0, explicitWhen = null) {
    this._stopReferenceSource();
    if (!this.refAudioBuffer || !this.refConfig.enabled || this.isExporting) return;
    const Tone = typeof window !== 'undefined' ? window.Tone : null;
    if (!Tone) return;
    const ctx = getToneContext(Tone);
    const rawCtx = (ctx && ctx.rawContext) || ctx;
    if (!rawCtx || typeof rawCtx.createBufferSource !== 'function') return;

    if (!this._refGainNode || this._refGainNode.context !== rawCtx) {
      this._refGainNode = rawCtx.createGain();
      this._refGainNode.connect(rawCtx.destination);
    }
    this._refGainNode.gain.setValueAtTime(this.refConfig.volume, rawCtx.currentTime);

    const offsetSec = (Number(transportSec) || 0) + (this.refConfig.offsetMs || 0) / 1000;
    if (offsetSec >= this.refAudioBuffer.duration - 0.01) return;

    const baseWhen = Number.isFinite(explicitWhen)
      ? Math.max(rawCtx.currentTime, explicitWhen)
      : rawCtx.currentTime + Math.max(0, startDelaySec);

    const src = rawCtx.createBufferSource();
    src.buffer = this.refAudioBuffer;
    src.connect(this._refGainNode);
    this._refSource = src;

    try {
      if (offsetSec < 0) {
        src.start(baseWhen + Math.abs(offsetSec), 0);
      } else {
        src.start(baseWhen, offsetSec);
      }
    } catch (_) {
      this._stopReferenceSource();
    }
  }

  /**
   * Nghe thử ngay 1 hợp âm (khi người dùng chọn hợp âm trong Chord Picker)
   */
  async auditionChord(voicedChord) {
    if (!voicedChord || !Number.isFinite(voicedChord.bassMidi)) return;
    this.unlockSync();
    await this.ensureReady();
    const useSampled = this._isSampledChordTimbre(this.state.chordTimbre);
    const synth = useSampled ? null : this._getChordSynth(this.state.chordTimbre);
    const bassSynth = this._getBassSynth();
    const baseNow = getToneNow(window.Tone) + 0.005;
    try {
      const bt = this._nextSafeTime('bass', baseNow);
      bassSynth.triggerAttackRelease(midiToToneNote(Math.round(voicedChord.bassMidi)), 0.85, bt, 0.74);
    } catch (_) {}
    const upper = voicedChord.upperMidis || [];
    upper.forEach((midi, idx) => {
      if (!Number.isFinite(midi)) return;
      const t = this._nextSafeTime('chord', baseNow + (idx + 1) * 0.022);
      const vel = Math.max(0.2, Math.min(0.9, 0.68 - idx * 0.03));
      try {
        if (useSampled) {
          pianoEngine.triggerStudioChordNote(Math.round(midi), 0.75, t, vel, this.state.chordTimbre);
        } else {
          synth.triggerAttackRelease(midiToToneNote(Math.round(midi)), 0.75, t, vel);
        }
      } catch (_) {}
    });
  }

  /**
   * Ước lượng độ trễ tổng (Tone lookAhead + start offset + phần cứng đầu ra) để căn thẳng đầu beat 0
   */
  getRecordLatencyCompSec() {
    const Tone = window.Tone;
    const ctx = getToneContext(Tone);
    const lookAhead = ctx ? (ctx.lookAhead || 0.15) : 0.15;
    const baseLatency =
      ctx && ctx.rawContext && typeof ctx.rawContext.baseLatency === 'number'
        ? ctx.rawContext.baseLatency
        : 0.02;
    return Math.max(0.06, Math.min(0.40, lookAhead + 0.03 + baseLatency));
  }

  async play(fromStart = false, { muteVocal = false, recordingTrack = null } = {}) {
    this.unlockSync();
    if (this._playStartPromise) return this._playStartPromise;
    this._playStartPromise = (async () => {
      try {
        await this.ensureReady();
        const Tone = window.Tone;
        const ctx = getToneContext(Tone);
        const transport = getToneTransport(Tone);
        const dest = getToneDestination(Tone);
        if (dest) dest.mute = false;
        this._muteVocalDuringRecord = Boolean(muteVocal);
        this._recordingTrackMask = recordingTrack;
        if (fromStart || !this.isPlaying) {
          const imm = ctx && typeof ctx.immediate === 'function' ? ctx.immediate() : undefined;
          try { transport.stop(imm); } catch (_) { transport.stop(); }
          transport.cancel(0);
          transport.seconds = 0;
        }
        this.rebuildSchedule();
        const startPos = fromStart || !this.isPlaying ? 0 : transport.seconds;
        const leadSec = fromStart || !this.isPlaying ? 0.10 : 0.06;
        const hwNow = ctx && ctx.rawContext ? ctx.rawContext.currentTime : getToneNow(Tone);
        const targetStartTime = (Number.isFinite(hwNow) ? hwNow : 0) + leadSec;
        const safePos = Number.isFinite(startPos) ? Math.max(0, startPos) : 0;
        this._skipNextLoopRefRestart = safePos < 0.02;
        transport.start(targetStartTime, safePos);
        this.isPlaying = true;
        if (this.refConfig.enabled && this.refAudioBuffer) {
          this._startReferenceAtTransport(safePos, 0, targetStartTime);
        }
      } finally {
        this._playStartPromise = null;
      }
    })();
    return this._playStartPromise;
  }

  async seekToBar(barIndex, autoPlay = true) {
    this.unlockSync();
    await this.ensureReady();
    const Tone = window.Tone;
    const ctx = getToneContext(Tone);
    const transport = getToneTransport(Tone);
    const dest = getToneDestination(Tone);
    if (dest) dest.mute = false;

    const totalBars = Math.max(4, Math.min(64, Math.round(Number(this.state.totalBars) || 4)));
    const safeBar = Math.max(0, Math.min(totalBars - 1, Math.floor(Number(barIndex) || 0)));
    const bpm = Math.max(40, Math.min(240, Number(this.state.bpm) || 84));
    const ppq = Math.max(192, Number(transport.PPQ) || 480);
    const targetTicks = Math.round(safeBar * 4 * ppq);
    const targetSec = safeBar * 4 * (60 / bpm);

    const wasPlaying = this.isPlaying;
    const imm = ctx && typeof ctx.immediate === 'function' ? ctx.immediate() : undefined;
    try { transport.stop(imm); } catch (_) { try { transport.stop(); } catch (_) {} }
    this._stopReferenceSource();
    transport.cancel(0);
    this._releaseAllSynths();

    this.rebuildSchedule();
    try {
      transport.ticks = targetTicks;
    } catch (_) {
      transport.seconds = targetSec;
    }

    if (autoPlay || wasPlaying) {
      const hwNow = ctx && ctx.rawContext ? ctx.rawContext.currentTime : getToneNow(Tone);
      const targetStartTime = (Number.isFinite(hwNow) ? hwNow : 0) + 0.06;
      this._skipNextLoopRefRestart = safeBar === 0;
      transport.start(targetStartTime, `${targetTicks}i`);
      this.isPlaying = true;
      if (this.refConfig.enabled && this.refAudioBuffer) {
        this._startReferenceAtTransport(targetSec, 0, targetStartTime);
      }
    }
    return safeBar;
  }

  stop() {
    if (!this.initialized) return;
    const Tone = window.Tone;
    const ctx = getToneContext(Tone);
    const transport = getToneTransport(Tone);
    this.cancelCountIn();
    this._stopReferenceSource();
    this._skipNextLoopRefRestart = false;
    try {
      const imm = ctx && typeof ctx.immediate === 'function' ? ctx.immediate() : undefined;
      transport.stop(imm);
      transport.seconds = 0;
      transport.cancel(0);
    } catch (_) {}
    this.isPlaying = false;
    this._muteVocalDuringRecord = false;
    this._recordingTrackMask = null;

    // Nhả hết nốt đang ngân & reset bộ đếm timestamp
    this._releaseAllSynths();
    if (this.vocalPlayer) {
      try { this.vocalPlayer.stop(); } catch (_) {}
    }
    ['lead', 'backing'].forEach((tid) => {
      const tr = this.vocalTracks[tid];
      if (tr && tr.player) {
        try { tr.player.stop(); } catch (_) {}
      }
    });
  }

  /**
   * Trả về vị trí playhead hiện tại theo đơn vị beat (0 .. totalBars*4) khớp đồng hồ phần cứng
   */
  getCurrentBeat() {
    if (!this.initialized || !this.isPlaying) return 0;
    const Tone = window.Tone;
    const ctx = getToneContext(Tone);
    const transport = getToneTransport(Tone);
    const totalBeats = this.state.totalBars * 4;
    const ppq = Math.max(192, Number(transport.PPQ) || 480);
    const totalTicks = totalBeats * ppq;
    if (totalTicks <= 0) return 0;

    const immediateSec = ctx && typeof ctx.immediate === 'function' ? ctx.immediate() : undefined;
    const rawTicks =
      immediateSec !== undefined && typeof transport.getTicksAtTime === 'function'
        ? transport.getTicksAtTime(immediateSec)
        : transport.ticks;
    if (!Number.isFinite(rawTicks) || rawTicks < 0) return 0;
    const curTicks = ((rawTicks % totalTicks) + totalTicks) % totalTicks;
    return (curTicks / totalTicks) * totalBeats;
  }

  /**
   * Đọc mức tín hiệu tức thời [0..1] trên 5 kênh Mixer cho đèn Level Meter
   */
  getChannelLevels() {
    const empty = { chords: 0, melody: 0, drums: 0, vocal: 0, vocal2: 0 };
    if (!this.initialized || !this.isPlaying || !this.channelMeters) return empty;
    const out = {};
    for (const [key, meter] of Object.entries(this.channelMeters)) {
      let raw = 0;
      try {
        const val = meter.getValue();
        raw = Array.isArray(val) ? Math.max(...val) : Number(val) || 0;
      } catch (_) {}
      out[key] = raw > 0.0005 ? Math.min(1, Math.pow(raw * 2.8, 0.62)) : 0;
    }
    return out;
  }

  /**
   * Đếm vào 1 ô nhịp (4 phách rõ ràng) trước khi thu micro
   * Trả về true nếu hoàn thành trọn 4 phách, false nếu bị hủy giữa chừng
   */
  async runCountIn(onBeat) {
    await this.ensureReady();
    this.stop();
    this._countInCancelled = false;
    this._countInTimers = [];

    const Tone = window.Tone;
    const beatSec = 60 / this.state.bpm;
    const startAudioTime = getToneNow(Tone) + 0.05;

    for (let i = 0; i < 4; i++) {
      const pitch = i === 0 ? 'C6' : 'G5';
      const vel = i === 0 ? 0.9 : 0.65;
      try {
        this.countInSynth.triggerAttackRelease(pitch, '32n', startAudioTime + i * beatSec, vel);
      } catch (_) {}
    }

    return new Promise((resolve) => {
      for (let i = 0; i < 4; i++) {
        const t = setTimeout(() => {
          if (this._countInCancelled) return;
          if (onBeat) onBeat(i + 1); // 1, 2, 3, 4
        }, Math.max(0, Math.round((0.05 + i * beatSec) * 1000)));
        this._countInTimers.push(t);
      }

      const endTimer = setTimeout(() => {
        this._countInTimers = [];
        resolve(!this._countInCancelled);
      }, Math.round((0.05 + 4 * beatSec) * 1000));
      this._countInTimers.push(endTimer);
    });
  }

  cancelCountIn() {
    this._countInCancelled = true;
    this._countInTimers.forEach((id) => clearTimeout(id));
    this._countInTimers = [];
  }

  /**
   * Thu lại trọn 1 vòng lặp từ đầu ra Master bằng Tone.Recorder và tải xuống
   */
  async exportLoopAudio(onProgress) {
    await this.ensureReady();
    if (this.isExporting) return null;
    const Tone = window.Tone;

    if (typeof MediaRecorder === 'undefined' || !Tone.Recorder) {
      throw new Error('Trình duyệt hiện tại không hỗ trợ Tone.Recorder để xuất âm thanh.');
    }

    this.isExporting = true;
    const wasPlaying = this.isPlaying;
    this.stop();

    const recorder = new Tone.Recorder();
    (this.masterLimiter || this.masterComp).connect(recorder);

    const totalBeats = this.state.totalBars * 4;
    const loopDurationSec = totalBeats * (60 / this.state.bpm);
    const hasVocalTail = this.vocalTracks.lead.hasAudio || this.vocalTracks.backing.hasAudio;
    const tailSec = hasVocalTail ? 1.1 : 0.55;

    const transport = getToneTransport(Tone);

    try {
      this.rebuildSchedule();
      transport.loop = false; // Chỉ phát đúng 1 vòng + đuôi reverb
      await recorder.start();
      transport.start('+0.04', 0);
      this.isPlaying = true;

      const startMs = performance.now();
      const totalMs = (loopDurationSec + tailSec) * 1000;

      await new Promise((resolve) => {
        const tick = () => {
          const elapsed = performance.now() - startMs;
          const pct = Math.min(99, Math.round((elapsed / totalMs) * 100));
          if (onProgress) onProgress(pct);
          if (elapsed >= totalMs) {
            resolve();
          } else {
            requestAnimationFrame(tick);
          }
        };
        requestAnimationFrame(tick);
      });

      this.stop();
      const blob = await recorder.stop();
      if (onProgress) onProgress(100);

      // Xác định đuôi file chuẩn theo MIME thực tế
      const mime = blob.type || 'audio/webm';
      let ext = 'webm';
      if (mime.includes('mp4') || mime.includes('m4a')) ext = 'm4a';
      else if (mime.includes('ogg')) ext = 'ogg';
      else if (mime.includes('wav')) ext = 'wav';

      return { blob, ext, mime };
    } finally {
      try {
        (this.masterLimiter || this.masterComp).disconnect(recorder);
        recorder.dispose();
      } catch (_) {}
      transport.loop = true;
      this.isExporting = false;
      if (wasPlaying) {
        this.rebuildSchedule();
      }
    }
  }

  /**
   * Phát tiếng Piano mẫu & phản hồi riêng cho phân khu Học nhạc (không bị ảnh hưởng bởi Mute Studio)
   */
  async playTrainerPiano(midi, duration = 0.65, velocity = 0.82) {
    if (!Number.isFinite(midi)) return;
    this.unlockSync();
    await this.ensureReady();
    this._ensureTrainerSynths();
    if (!pianoEngine.isLoaded()) {
      await pianoEngine.preload();
    }
    const t = this._nextSafeTime('trainer', getToneNow(window.Tone) + 0.005);
    const dur = Number.isFinite(duration) ? Math.max(0.05, duration) : 0.65;
    const vel = Number.isFinite(velocity) ? Math.max(0.1, Math.min(0.95, velocity)) : 0.82;
    try {
      pianoEngine.triggerAttackRelease(Math.round(midi), dur, t, vel);
    } catch (_) {}
  }

  async playTrainerWrong() {
    this.unlockSync();
    await this.ensureReady();
    this._ensureTrainerSynths();
    const t = this._nextSafeTime('trainer', getToneNow(window.Tone) + 0.005);
    try {
      this.trainerWrongSynth.triggerAttackRelease('F2', 0.09, t, 0.55);
    } catch (_) {}
  }

  async playTrainerClick(accent = false) {
    this.unlockSync();
    await this.ensureReady();
    this._ensureTrainerSynths();
    const t = this._nextSafeTime('click', getToneNow(window.Tone) + 0.005);
    try {
      this.trainerClickSynth.triggerAttackRelease(
        accent ? 'C6' : 'G5',
        '32n',
        t,
        accent ? 0.72 : 0.45
      );
    } catch (_) {}
  }

  playRhythmMetronome(isDownbeat = false, requestedTime = null) {
    this.unlockSync();
    if (!this.initialized) {
      this.ensureReady()
        .then(() => {
          this._ensureTrainerSynths();
          const t = this._nextSafeTime('click', getToneNow(window.Tone));
          this.trainerClickSynth?.triggerAttackRelease(
            isDownbeat ? 'C6' : 'G5',
            '32n',
            t,
            isDownbeat ? 0.72 : 0.44
          );
        })
        .catch(() => {});
      return;
    }
    this._ensureTrainerSynths();
    const imm =
      window.Tone && typeof window.Tone.immediate === 'function'
        ? window.Tone.immediate()
        : getToneNow(window.Tone);
    const t = this._nextSafeTime('click', Number.isFinite(requestedTime) ? requestedTime : imm);
    try {
      this.trainerClickSynth?.triggerAttackRelease(
        isDownbeat ? 'C6' : 'G5',
        '32n',
        t,
        isDownbeat ? 0.72 : 0.44
      );
    } catch (_) {}
  }

  playRhythmTap({ soundMode = 'rimshot', accent = false, velocity = 0.85, chordMidis = null } = {}) {
    this.unlockSync();
    const vel = Number.isFinite(velocity) ? Math.max(0.15, Math.min(0.95, velocity)) : 0.85;
    const triggerNow = () => {
      this._ensureTrainerSynths();
      const imm =
        window.Tone && typeof window.Tone.immediate === 'function'
          ? window.Tone.immediate()
          : getToneNow(window.Tone);

      if (soundMode === 'piano' && pianoEngine.isLoaded()) {
        const notes =
          Array.isArray(chordMidis) && chordMidis.length > 0 ? chordMidis : [63, 67, 70, 74];
        pianoEngine.setFeltMode(true);
        notes.forEach((m) => {
          if (Number.isFinite(m)) {
            pianoEngine.triggerAttackRelease(Math.round(m), 0.36, imm, vel * 0.85);
          }
        });
        return;
      }

      const t = this._nextSafeTime('rhythmWood', imm);
      try {
        this.rhythmWoodSynth?.triggerAttackRelease(accent ? 'G5' : 'D5', 0.04, t, vel);
      } catch (_) {}
    };

    if (!this.initialized) {
      this.ensureReady().then(triggerNow).catch(() => {});
      return;
    }
    triggerNow();
  }

  stopTrainerAudio() {
    this._heldTrainerMidis.clear();
    this._activeTrainerNotes.clear();
    pianoEngine.releaseAll();
    Object.values(this.trainerSynths || {}).forEach((s) => {
      try {
        s.releaseAll();
      } catch (_) {}
    });
  }

  async trainerNoteOn(midi, velocity = 0.82, timbreId = null) {
    if (!Number.isFinite(midi)) return;
    const rounded = Math.max(21, Math.min(108, Math.round(midi)));
    const vel = Number.isFinite(velocity) ? Math.max(0.08, Math.min(0.95, velocity)) : 0.82;
    this._heldTrainerMidis.add(rounded);
    this.unlockSync();

    const useTimbre = timbreId || this.trainerTimbre || 'u4_felt';
    // Hot path đồng bộ tuyệt đối: phát ngay ở Tone.immediate() nếu context & sampler đã sẵn sàng
    if (this.initialized && this._isSampledTrainerTimbre(useTimbre) && pianoEngine.isLoaded()) {
      pianoEngine.setFeltMode(useTimbre !== 'grand_sampled' && useTimbre !== 'grand');
      pianoEngine.triggerLiveNoteOn(rounded, vel);
      this._activeTrainerNotes.set(rounded, useTimbre);
      return;
    }

    if (!this.initialized || !this.isAudioRunning()) {
      await this.ensureReady();
    }
    if (this._isSampledTrainerTimbre(useTimbre) && !pianoEngine.isLoaded()) {
      await pianoEngine.preload();
    }
    const t =
      window.Tone && typeof window.Tone.immediate === 'function'
        ? window.Tone.immediate()
        : getToneNow(window.Tone);

    if (this._isSampledTrainerTimbre(useTimbre)) {
      pianoEngine.setFeltMode(useTimbre !== 'grand_sampled' && useTimbre !== 'grand');
      if (!this._heldTrainerMidis.has(rounded)) {
        pianoEngine.triggerAttackRelease(rounded, 0.24, t, vel);
        return;
      }
      if (this._activeTrainerNotes.has(rounded)) {
        const prevTimbre = this._activeTrainerNotes.get(rounded);
        if (!this._isSampledTrainerTimbre(prevTimbre)) {
          const prevSynth = this._getTrainerSynth(prevTimbre);
          try { prevSynth?.triggerRelease(midiToToneNote(rounded), t); } catch (_) {}
        }
      }
      pianoEngine.triggerLiveNoteOn(rounded, vel, t);
      this._activeTrainerNotes.set(rounded, useTimbre);
      return;
    }

    const synth = this._getTrainerSynth(useTimbre);
    if (!synth) return;

    const noteName = midiToToneNote(rounded);
    try {
      if (!this._heldTrainerMidis.has(rounded)) {
        synth.triggerAttackRelease(noteName, 0.24, t, vel);
        return;
      }
      if (this._activeTrainerNotes.has(rounded)) {
        const prevTimbre = this._activeTrainerNotes.get(rounded);
        if (this._isSampledTrainerTimbre(prevTimbre)) {
          pianoEngine.triggerLiveNoteOff(rounded, t);
        } else {
          const prevSynth = this._getTrainerSynth(prevTimbre);
          try { prevSynth?.triggerRelease(noteName, t); } catch (_) {}
        }
      }
      synth.triggerAttack(noteName, t, vel);
      this._activeTrainerNotes.set(rounded, useTimbre);
    } catch (_) {}
  }

  trainerNoteOff(midi) {
    if (!Number.isFinite(midi)) return;
    const rounded = Math.max(21, Math.min(108, Math.round(midi)));
    this._heldTrainerMidis.delete(rounded);
    if (!this.initialized) return;

    const timbre = this._activeTrainerNotes.get(rounded) || this.trainerTimbre || 'u4_felt';
    this._activeTrainerNotes.delete(rounded);

    if (this._isSampledTrainerTimbre(timbre)) {
      pianoEngine.triggerLiveNoteOff(rounded);
      return;
    }
    const synth = this._getTrainerSynth(timbre);
    if (!synth) return;

    const t =
      window.Tone && typeof window.Tone.immediate === 'function'
        ? window.Tone.immediate()
        : getToneNow(window.Tone);
    try {
      synth.triggerRelease(midiToToneNote(rounded), t);
    } catch (_) {}
  }

  async playTrainerChordPreview(midis = [], duration = 0.85, velocity = 0.70, timbreId = null) {
    if (!Array.isArray(midis) || midis.length === 0) return;
    this.unlockSync();
    await this.ensureReady();
    const useTimbre = timbreId || this.trainerTimbre || 'u4_felt';
    const dur = Number.isFinite(duration) ? Math.max(0.1, duration) : 0.85;
    const vel = Number.isFinite(velocity) ? Math.max(0.1, Math.min(0.92, velocity)) : 0.70;
    const baseNow = getToneNow(window.Tone) + 0.006;

    if (this._isSampledTrainerTimbre(useTimbre)) {
      if (!pianoEngine.isLoaded()) {
        await pianoEngine.preload();
      }
      midis.forEach((m, idx) => {
        if (!Number.isFinite(m)) return;
        const t = this._nextSafeTime('trainer', baseNow + idx * 0.018);
        pianoEngine.triggerAttackRelease(Math.round(m), dur, t, Math.max(0.2, vel - idx * 0.02));
      });
      return;
    }

    const synth = this._getTrainerSynth(useTimbre);
    if (!synth) return;

    midis.forEach((m, idx) => {
      if (!Number.isFinite(m)) return;
      const t = this._nextSafeTime('trainer', baseNow + idx * 0.018);
      try {
        synth.triggerAttackRelease(midiToToneNote(Math.round(m)), dur, t, Math.max(0.2, vel - idx * 0.02));
      } catch (_) {}
    });
  }

  async studioMidiNoteOn(midi, velocity = 0.82) {
    if (!Number.isFinite(midi)) return;
    const rounded = Math.max(21, Math.min(108, Math.round(midi)));
    const vel = Number.isFinite(velocity) ? Math.max(0.08, Math.min(0.95, velocity)) : 0.82;
    this._heldStudioMidis.add(rounded);
    this.unlockSync();
    if (!this.initialized || !this.isAudioRunning()) {
      await this.ensureReady();
    }
    const synth = this._getMelodySynth(this.state.melodyTimbre);
    if (!synth) return;
    const noteName = midiToToneNote(rounded);
    const t = this._nextSafeTime('melody', getToneNow(window.Tone) + 0.004);
    try {
      if (!this._heldStudioMidis.has(rounded)) {
        synth.triggerAttackRelease(noteName, 0.24, t, vel);
        return;
      }
      synth.triggerAttack(noteName, t, vel);
    } catch (_) {}
  }

  studioMidiNoteOff(midi) {
    if (!Number.isFinite(midi)) return;
    const rounded = Math.max(21, Math.min(108, Math.round(midi)));
    this._heldStudioMidis.delete(rounded);
    if (!this.initialized) return;
    const synth = this._getMelodySynth(this.state.melodyTimbre);
    if (!synth) return;
    const t = this._nextSafeTime('melody', getToneNow(window.Tone) + 0.004);
    try {
      synth.triggerRelease(midiToToneNote(rounded), t);
    } catch (_) {}
  }

  async auditionDrumHit(drumType, openHat = false, velocity = 0.85) {
    if (!drumType) return;
    this.unlockSync();
    await this.ensureReady();
    const safeVel = Number.isFinite(velocity) ? Math.max(0.1, Math.min(0.95, velocity)) : 0.85;
    const t = getToneNow(window.Tone) + 0.008;
    this._triggerDrum(drumType, t, safeVel, Boolean(openHat));
  }

  /**
   * Kết xuất siêu tốc 1 vòng lặp Beat (Hợp âm + Giai điệu MIDI + Trống + Mixer + Timbre)
   * sang AudioBuffer Stereo 44.1kHz bằng OfflineAudioContext (hoạt động ngay cả trước khi bấm Phát)
   */
  async _renderBeatChunkOffline({
    AC,
    sr = 44100,
    beatSec,
    chunkStartBar,
    chunkEndBar,
    tailSec = 1.0,
    accEvents,
    melEvents,
    drumEvents,
    chordGain,
    melodyGain,
    drumGain,
    cTimbre,
    mTimbre,
    pianoSamples = null,
  }) {
    const chunkStartBeat = chunkStartBar * 4;
    const chunkEndBeat = chunkEndBar * 4;
    const chunkStartSec = chunkStartBeat * beatSec;
    const chunkDurSec = (chunkEndBeat - chunkStartBeat) * beatSec;
    const renderDurSec = chunkDurSec + tailSec;
    const renderFrames = Math.max(1, Math.ceil(renderDurSec * sr));
    const offline = new AC(2, renderFrames, sr);
    const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

    const outBus = offline.createGain();
    outBus.gain.value = 1.0;
    outBus.connect(offline.destination);

    // 1. Hợp âm & Bass (Shared BiquadFilters giảm >90% số node mỗi chunk)
    if (chordGain > 0.001 && accEvents.length > 0) {
      const chChords = offline.createGain();
      chChords.gain.value = chordGain;
      chChords.connect(outBus);

      const bassFilter = offline.createBiquadFilter();
      bassFilter.type = 'lowpass';
      bassFilter.frequency.value = 560;
      bassFilter.connect(chChords);

      const staticCutoff =
        cTimbre === 'u4_felt'
          ? 1850
          : cTimbre === 'grand_sampled'
            ? 5200
            : cTimbre === 'modern_piano'
              ? 1650
              : cTimbre === 'piano'
                ? 2600
                : cTimbre === 'pad'
                  ? 1400
                  : cTimbre === 'guitar'
                    ? 3200
                    : 2500;
      const chordFilter = offline.createBiquadFilter();
      chordFilter.type = 'lowpass';
      chordFilter.frequency.value = staticCutoff;
      if (cTimbre === 'u4_felt') {
        const feltShelf = offline.createBiquadFilter();
        feltShelf.type = 'lowshelf';
        feltShelf.frequency.value = 250;
        feltShelf.gain.value = 3.0;
        chordFilter.connect(feltShelf);
        feltShelf.connect(chChords);
      } else {
        chordFilter.connect(chChords);
      }

      const useSampledChord =
        (cTimbre === 'u4_felt' || cTimbre === 'grand_sampled') &&
        Array.isArray(pianoSamples) &&
        pianoSamples.length > 0;
      const findNearestSample = (midi) => {
        let best = pianoSamples[0];
        let bestDist = Math.abs(best.midi - midi);
        for (let idx = 1; idx < pianoSamples.length; idx++) {
          const d = Math.abs(pianoSamples[idx].midi - midi);
          if (d < bestDist) {
            best = pianoSamples[idx];
            bestDist = d;
          }
        }
        return best;
      };

      const makeWave = (partials) => {
        const real = new Float32Array(partials.length + 1);
        const imag = new Float32Array(partials.length + 1);
        partials.forEach((amp, i) => {
          imag[i + 1] = amp;
        });
        return offline.createPeriodicWave(real, imag);
      };
      const modernPianoWave = cTimbre === 'modern_piano' ? makeWave([1, 0.56, 0.22, 0.08, 0.025, 0.008]) : null;
      const pianoWave = cTimbre === 'piano' ? makeWave([1, 0.45, 0.22, 0.1, 0.045, 0.018]) : null;
      const guitarWave = cTimbre === 'guitar' ? makeWave([1, 0.68, 0.44, 0.28, 0.16, 0.08, 0.035]) : null;

      accEvents.forEach((ev) => {
        if (ev.startBeat < chunkStartBeat || ev.startBeat >= chunkEndBeat) return;
        const start = Math.max(0, ev.startBeat * beatSec - chunkStartSec);
        const rawDur = Math.max(0.06, ev.durationBeat * beatSec);
        const end = Math.min(renderDurSec - 0.005, start + rawDur + (cTimbre === 'pad' ? 0.35 : 0.28));
        if (end <= start + 0.02) return;
        const dur = Math.min(rawDur, end - start);
        const isBass = ev.role === 'bass';

        // Hợp âm thu thật: render trực tiếp bằng 21 file mẫu Salamander ./assets/samples/piano/
        if (!isBass && useSampledChord) {
          const nearest = findNearestSample(ev.midi);
          const src = offline.createBufferSource();
          src.buffer = nearest.buffer;
          src.playbackRate.setValueAtTime(Math.pow(2, (ev.midi - nearest.midi) / 12), start);

          const env = offline.createGain();
          const peak = Math.max(0.03, Math.min(0.42, ev.velocity * 0.34));
          const releaseStart = Math.max(start + 0.02, Math.min(end - 0.02, start + dur));
          env.gain.setValueAtTime(0.0001, start);
          env.gain.linearRampToValueAtTime(peak, Math.min(releaseStart, start + 0.005));
          env.gain.setValueAtTime(peak, releaseStart);
          env.gain.exponentialRampToValueAtTime(0.0002, end);

          src.connect(env);
          env.connect(chordFilter);
          src.start(start);
          src.stop(end + 0.02);
          return;
        }

        const freq = midiToHz(ev.midi);
        const osc = offline.createOscillator();
        const sub = offline.createOscillator();
        const env = offline.createGain();
        const subG = offline.createGain();

        osc.frequency.setValueAtTime(freq, start);

        let targetFilter = isBass ? bassFilter : chordFilter;
        if (isBass) {
          osc.type = 'triangle';
          sub.type = 'sine';
          sub.frequency.setValueAtTime(freq * 0.5, start);
        } else if (cTimbre === 'dark_brass' || cTimbre === 'stage_pluck') {
          const swept = offline.createBiquadFilter();
          swept.type = 'lowpass';
          swept.frequency.setValueAtTime(cTimbre === 'dark_brass' ? 2550 : 3400, start);
          swept.frequency.exponentialRampToValueAtTime(
            cTimbre === 'dark_brass' ? 1150 : 980,
            Math.min(end, start + (cTimbre === 'dark_brass' ? 0.18 : 0.16))
          );
          swept.connect(chChords);
          targetFilter = swept;

          osc.type = 'sawtooth';
          osc.detune.setValueAtTime(cTimbre === 'dark_brass' ? -10 : -6, start);
          sub.type = cTimbre === 'dark_brass' ? 'sawtooth' : 'square';
          sub.detune.setValueAtTime(cTimbre === 'dark_brass' ? 10 : 6, start);
          sub.frequency.setValueAtTime(freq, start);
        } else if (cTimbre === 'modern_piano') {
          osc.setPeriodicWave(modernPianoWave);
          sub.type = 'sine';
          sub.frequency.setValueAtTime(freq * 0.5, start);
        } else if (cTimbre === 'piano') {
          osc.setPeriodicWave(pianoWave);
          sub.type = 'sine';
          sub.frequency.setValueAtTime(freq, start);
        } else if (cTimbre === 'pad') {
          osc.type = 'sawtooth';
          osc.detune.setValueAtTime(-9, start);
          sub.type = 'sawtooth';
          sub.detune.setValueAtTime(9, start);
          sub.frequency.setValueAtTime(freq, start);
        } else if (cTimbre === 'guitar') {
          osc.setPeriodicWave(guitarWave);
          sub.type = 'triangle';
          sub.frequency.setValueAtTime(freq, start);
        } else {
          osc.type = 'sine';
          sub.type = 'triangle';
          sub.frequency.setValueAtTime(freq * 2, start);
        }

        const peak = Math.max(
          0.02,
          ev.velocity * (isBass ? 0.22 : cTimbre === 'dark_brass' || cTimbre === 'stage_pluck' ? 0.11 : 0.12)
        );
        const atk = !isBass && cTimbre === 'pad' ? 0.18 : 0.015;
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(peak, Math.min(end - 0.02, start + atk));
        const midRatio = cTimbre === 'stage_pluck' ? 0.16 : cTimbre === 'dark_brass' ? 0.48 : 0.36;
        env.gain.exponentialRampToValueAtTime(Math.max(0.0005, peak * midRatio), Math.min(end, start + dur));
        env.gain.linearRampToValueAtTime(0.0001, end);

        subG.gain.value = isBass
          ? 0.36
          : cTimbre === 'pad'
            ? 0.5
            : cTimbre === 'dark_brass'
              ? 0.65
              : cTimbre === 'stage_pluck'
                ? 0.32
                : cTimbre === 'modern_piano'
                  ? 0.22
                  : 0.14;

        osc.connect(env);
        sub.connect(subG);
        subG.connect(env);
        env.connect(targetFilter);

        osc.start(start);
        sub.start(start);
        osc.stop(end + 0.01);
        sub.stop(end + 0.01);
      });
    }

    // 2. Giai điệu MIDI (Shared Filter)
    if (melodyGain > 0.001 && melEvents.length > 0) {
      const chMelody = offline.createGain();
      chMelody.gain.value = melodyGain;
      chMelody.connect(outBus);

      const melFilter = offline.createBiquadFilter();
      melFilter.type = 'lowpass';
      melFilter.frequency.value = mTimbre === 'lead' ? 2350 : mTimbre === 'flute' ? 2800 : 3600;
      melFilter.connect(chMelody);

      let fluteWave = null;
      if (mTimbre === 'flute') {
        const partials = [1, 0.26, 0.09, 0.03];
        const real = new Float32Array(partials.length + 1);
        const imag = new Float32Array(partials.length + 1);
        partials.forEach((amp, i) => { imag[i + 1] = amp; });
        fluteWave = offline.createPeriodicWave(real, imag);
      }

      melEvents.forEach((ev) => {
        if (ev.startBeat < chunkStartBeat || ev.startBeat >= chunkEndBeat) return;
        const start = Math.max(0, ev.startBeat * beatSec - chunkStartSec);
        const rawDur = Math.max(0.06, ev.durationBeat * beatSec);
        const end = Math.min(renderDurSec - 0.005, start + rawDur + 0.16);
        if (end <= start + 0.02) return;
        const dur = Math.min(rawDur, end - start);

        const freq = midiToHz(ev.midi);
        const osc = offline.createOscillator();
        const over = offline.createOscillator();
        const overG = offline.createGain();
        const env = offline.createGain();

        osc.frequency.setValueAtTime(freq, start);
        if (mTimbre === 'lead') {
          osc.type = 'sawtooth';
          osc.detune.setValueAtTime(-6, start);
          over.type = 'sawtooth';
          over.detune.setValueAtTime(6, start);
          over.frequency.setValueAtTime(freq, start);
        } else if (mTimbre === 'flute') {
          osc.setPeriodicWave(fluteWave);
          over.type = 'sine';
          over.frequency.setValueAtTime(freq * 2, start);
        } else {
          osc.type = 'sine';
          over.type = 'triangle';
          over.frequency.setValueAtTime(mTimbre === 'bell' ? freq * 3 : freq * 2, start);
        }

        const peak = Math.max(0.02, ev.velocity * 0.18);
        const atk = mTimbre === 'flute' ? 0.045 : 0.015;
        env.gain.setValueAtTime(0.0001, start);
        env.gain.linearRampToValueAtTime(peak, Math.min(end - 0.015, start + atk));
        env.gain.exponentialRampToValueAtTime(Math.max(0.0005, peak * 0.3), Math.min(end, start + dur));
        env.gain.linearRampToValueAtTime(0.0001, end);

        overG.gain.value = mTimbre === 'lead' ? 0.45 : 0.15;

        osc.connect(env);
        over.connect(overG);
        overG.connect(env);
        env.connect(melFilter);

        osc.start(start);
        over.start(start);
        osc.stop(end + 0.01);
        over.stop(end + 0.01);
      });
    }

    // 3. Bộ trống dùng chung Shared BiquadFilters (Kick 808 gọn chắc + Afro Rimshot sắc nét)
    if (drumGain > 0.001 && drumEvents.length > 0) {
      const chDrums = offline.createGain();
      chDrums.gain.value = drumGain;
      chDrums.connect(outBus);

      const snareFilter = offline.createBiquadFilter();
      snareFilter.type = 'bandpass';
      snareFilter.frequency.value = 1900;
      snareFilter.connect(chDrums);

      const clapFilter0 = offline.createBiquadFilter();
      clapFilter0.type = 'bandpass';
      clapFilter0.frequency.value = 1400;
      clapFilter0.Q.value = 1.1;
      clapFilter0.connect(chDrums);

      const clapFilter1 = offline.createBiquadFilter();
      clapFilter1.type = 'bandpass';
      clapFilter1.frequency.value = 1750;
      clapFilter1.Q.value = 0.85;
      clapFilter1.connect(chDrums);

      const hatFilter = offline.createBiquadFilter();
      hatFilter.type = 'highpass';
      hatFilter.frequency.value = 7200;
      hatFilter.connect(chDrums);

      const crashFilter = offline.createBiquadFilter();
      crashFilter.type = 'highpass';
      crashFilter.frequency.value = 4800;
      crashFilter.connect(chDrums);

      const rimBodyFilter = offline.createBiquadFilter();
      rimBodyFilter.type = 'bandpass';
      rimBodyFilter.frequency.value = 1550;
      rimBodyFilter.Q.value = 2.8;
      rimBodyFilter.connect(chDrums);

      const rimClickFilter = offline.createBiquadFilter();
      rimClickFilter.type = 'bandpass';
      rimClickFilter.frequency.value = 1750;
      rimClickFilter.Q.value = 2.4;
      rimClickFilter.connect(chDrums);

      const noiseBuf = offline.createBuffer(1, Math.floor(sr * 0.24), sr);
      const nData = noiseBuf.getChannelData(0);
      let seed = 918273;
      for (let i = 0; i < nData.length; i++) {
        seed = (seed * 16807) % 2147483647;
        nData[i] = (seed / 2147483647) * 2 - 1;
      }

      drumEvents.forEach((ev) => {
        if (ev.startBeat < chunkStartBeat || ev.startBeat >= chunkEndBeat) return;
        const start = Math.max(0, ev.startBeat * beatSec - chunkStartSec);
        const vel = ev.velocity || 0.7;

        if (ev.drumType === 'kick') {
          const osc = offline.createOscillator();
          const env = offline.createGain();
          const stopAt = Math.min(renderDurSec - 0.005, start + 0.19);
          osc.type = 'sine';
          osc.frequency.setValueAtTime(165, start);
          osc.frequency.exponentialRampToValueAtTime(46, Math.min(stopAt, start + 0.065));
          env.gain.setValueAtTime(vel * 0.56, start);
          env.gain.exponentialRampToValueAtTime(0.001, stopAt);
          osc.connect(env);
          env.connect(chDrums);
          osc.start(start);
          osc.stop(stopAt + 0.005);

          const clickOsc = offline.createOscillator();
          const clickEnv = offline.createGain();
          const clickEnd = Math.min(renderDurSec - 0.005, start + 0.018);
          clickOsc.type = 'triangle';
          clickOsc.frequency.setValueAtTime(2400, start);
          clickOsc.frequency.exponentialRampToValueAtTime(200, clickEnd);
          clickEnv.gain.setValueAtTime(vel * 0.20, start);
          clickEnv.gain.exponentialRampToValueAtTime(0.001, clickEnd);
          clickOsc.connect(clickEnv);
          clickEnv.connect(chDrums);
          clickOsc.start(start);
          clickOsc.stop(clickEnd + 0.004);
        } else if (ev.drumType === 'clap') {
          [0, 0.013].forEach((offset, layerIdx) => {
            const cStart = start + offset;
            if (cStart >= renderDurSec - 0.01) return;
            const src = offline.createBufferSource();
            src.buffer = noiseBuf;
            const env = offline.createGain();
            const stopAt = Math.min(renderDurSec - 0.005, cStart + (layerIdx === 0 ? 0.065 : 0.135));
            env.gain.setValueAtTime(vel * (layerIdx === 0 ? 0.30 : 0.24), cStart);
            env.gain.exponentialRampToValueAtTime(0.001, stopAt);
            src.connect(env);
            env.connect(layerIdx === 0 ? clapFilter0 : clapFilter1);
            src.start(cStart);
            src.stop(stopAt + 0.005);
          });
        } else if (ev.drumType === 'crash') {
          const src = offline.createBufferSource();
          src.buffer = noiseBuf;
          src.loop = true;
          const env = offline.createGain();
          const stopAt = Math.min(renderDurSec - 0.005, start + 0.58);
          env.gain.setValueAtTime(vel * 0.20, start);
          env.gain.exponentialRampToValueAtTime(0.001, stopAt);
          src.connect(env);
          env.connect(crashFilter);
          src.start(start);
          src.stop(stopAt + 0.005);
        } else if (ev.drumType === 'snare' || ev.drumType === 'hat') {
          const src = offline.createBufferSource();
          src.buffer = noiseBuf;
          const env = offline.createGain();
          const dec = ev.drumType === 'hat' ? (ev.openHat ? 0.16 : 0.042) : 0.14;
          const stopAt = Math.min(renderDurSec - 0.005, start + dec);
          env.gain.setValueAtTime(vel * (ev.drumType === 'hat' ? 0.16 : 0.28), start);
          env.gain.exponentialRampToValueAtTime(0.001, stopAt);
          src.connect(env);
          env.connect(ev.drumType === 'hat' ? hatFilter : snareFilter);
          src.start(start);
          src.stop(stopAt + 0.005);
        } else if (ev.drumType === 'rim') {
          const isAccent = vel >= 0.85;
          const osc = offline.createOscillator();
          const env = offline.createGain();
          const stopAt = Math.min(renderDurSec - 0.005, start + 0.045);
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(isAccent ? 1720 : 1480, start);
          osc.frequency.exponentialRampToValueAtTime(1240, stopAt);
          env.gain.setValueAtTime(vel * 0.34, start);
          env.gain.exponentialRampToValueAtTime(0.001, stopAt);
          osc.connect(env);
          env.connect(rimBodyFilter);
          osc.start(start);
          osc.stop(stopAt + 0.004);

          const clickSrc = offline.createBufferSource();
          clickSrc.buffer = noiseBuf;
          const clickEnv = offline.createGain();
          const clickEnd = Math.min(renderDurSec - 0.005, start + 0.022);
          clickEnv.gain.setValueAtTime(vel * (isAccent ? 0.28 : 0.19), start);
          clickEnv.gain.exponentialRampToValueAtTime(0.001, clickEnd);
          clickSrc.connect(clickEnv);
          clickEnv.connect(rimClickFilter);
          clickSrc.start(start);
          clickSrc.stop(clickEnd + 0.004);
        } else {
          const osc = offline.createOscillator();
          const env = offline.createGain();
          const stopAt = Math.min(renderDurSec - 0.005, start + 0.045);
          osc.type = 'sine';
          osc.frequency.setValueAtTime(ev.drumType === 'clickAccent' ? 1150 : 780, start);
          env.gain.setValueAtTime(vel * 0.24, start);
          env.gain.exponentialRampToValueAtTime(0.001, stopAt);
          osc.connect(env);
          env.connect(chDrums);
          osc.start(start);
          osc.stop(stopAt + 0.005);
        }
      });
    }

    return await offline.startRendering();
  }

  /**
   * Kết xuất siêu tốc vòng lặp hoặc toàn bài Beat Remix (tối đa 64 ô) qua Chunked 8-Bar + 1-Pass Master Chain
   * sang AudioBuffer Stereo 44.1kHz (giữ trần -2.5 dBFS & lọc ấm 4800Hz)
   */
  async renderBeatOffline(overrideConfig = null) {
    const AC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (!AC) {
      throw new Error('Trình duyệt không hỗ trợ OfflineAudioContext để kết xuất Beat.');
    }

    const cfg = {
      ...this.state,
      ...(overrideConfig || {}),
    };
    const bpm = Math.max(40, Math.min(240, Number(cfg.bpm) || 84));
    const totalBars = Math.max(4, Math.min(64, Math.round(Number(cfg.totalBars) || 4)));
    const beatSec = 60 / bpm;
    const loopDurationSec = totalBars * 4 * beatSec;
    const sr = 44100;
    const totalFrames = Math.max(1, Math.ceil(loopDurationSec * sr));

    const { allEvents: accEvents } = generateAccompanimentEvents({
      voicedChords: cfg.voicedChords || [],
      totalBars,
      bpm,
      chordStyle: cfg.chordStyle || 'rnb',
      drumPattern: cfg.drumPattern || 'lofi',
      humanize: cfg.humanize ?? 55,
      useCustomChordNotes: Boolean(cfg.useCustomChordNotes),
      customChordNotes: cfg.customChordNotes || null,
    });

    const melEvents = generateMelodyEvents({
      melodyNotes: cfg.melodyNotes || [],
      totalBars,
      bpm,
      humanize: cfg.humanize ?? 55,
    });

    const drumEvents =
      cfg.drumPattern && cfg.drumPattern !== 'off'
        ? generateDrumEvents({
            totalBars,
            bpm,
            drumPattern: cfg.drumPattern,
            chordStyle: cfg.chordStyle || 'rnb',
            humanize: cfg.humanize ?? 55,
            customDrumGrid: cfg.customDrumGrid ?? this.state.customDrumGrid,
          })
        : [];

    const mixer = cfg.mixer || this.state.mixer;
    const getMixGain = (key) => {
      const ch = mixer[key] || { volume: 80, muted: false, solo: false };
      if (!isMixerChannelAudible(mixer, key)) return 0;
      const norm = Math.max(0, Math.min(100, ch.volume)) / 100;
      return Math.pow(norm, 1.55) * 0.85;
    };

    const chordGain = getMixGain('chords');
    const melodyGain = getMixGain('melody');
    const drumGain = getMixGain('drums');
    const cTimbre = cfg.chordTimbre || 'rhodes';
    const mTimbre = cfg.melodyTimbre || 'bell';

    // Nếu chọn U4 Felt Piano / Grand Piano (Thu thật), nạp đủ 21 mẫu Salamander cục bộ để xuất WAV chuẩn 100%
    let pianoSamples = null;
    if (this._isSampledChordTimbre(cTimbre)) {
      if (typeof window !== 'undefined' && window.Tone) {
        pianoEngine.init(window.Tone, {
          trainerDest: this.masterBus,
          studioDest: this.channels?.chords || null,
        });
      }
      await pianoEngine.preload();
      if (!pianoEngine.isLoaded()) {
        throw new Error(pianoEngine.lastError || 'Chưa nạp được 21 mẫu Piano thu thật trong ./assets/samples/piano/');
      }
      pianoSamples = await pianoEngine.loadOfflineSampleList();
    }

    const rawBuf =
      typeof AudioBuffer === 'function'
        ? new AudioBuffer({ numberOfChannels: 2, length: totalFrames, sampleRate: sr })
        : new AC(2, 1, sr).createBuffer(2, totalFrames, sr);
    const rawL = rawBuf.getChannelData(0);
    const rawR = rawBuf.getChannelData(1);

    const CHUNK_BARS = 8;
    const TAIL_SEC = 1.0;
    for (let startBar = 0; startBar < totalBars; startBar += CHUNK_BARS) {
      const endBar = Math.min(totalBars, startBar + CHUNK_BARS);
      const chunkBuf = await this._renderBeatChunkOffline({
        AC,
        sr,
        beatSec,
        chunkStartBar: startBar,
        chunkEndBar: endBar,
        tailSec: TAIL_SEC,
        accEvents,
        melEvents,
        drumEvents,
        chordGain,
        melodyGain,
        drumGain,
        cTimbre,
        mTimbre,
        pianoSamples,
      });

      const offsetFrame = Math.round(startBar * 4 * beatSec * sr);
      const cL = chunkBuf.getChannelData(0);
      const cR = chunkBuf.numberOfChannels > 1 ? chunkBuf.getChannelData(1) : cL;
      const copyLen = Math.min(chunkBuf.length, totalFrames - offsetFrame);
      for (let i = 0; i < copyLen; i++) {
        rawL[offsetFrame + i] += cL[i];
        rawR[offsetFrame + i] += cR[i];
      }
    }

    // 1 lượt Master Chain chuẩn phòng thu cho toàn bài
    const masterOffline = new AC(2, totalFrames, sr);
    const src = masterOffline.createBufferSource();
    src.buffer = rawBuf;

    const limiter = masterOffline.createDynamicsCompressor();
    limiter.threshold.value = -2.5;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.002;
    limiter.release.value = 0.08;
    limiter.connect(masterOffline.destination);

    const masterComp = masterOffline.createDynamicsCompressor();
    masterComp.threshold.value = -18;
    masterComp.knee.value = 12;
    masterComp.ratio.value = 2.2;
    masterComp.attack.value = 0.025;
    masterComp.release.value = 0.25;
    masterComp.connect(limiter);

    const warmFilter = masterOffline.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.value = 5400;
    warmFilter.Q.value = 0.7;
    warmFilter.connect(masterComp);

    const masterBus = masterOffline.createGain();
    masterBus.gain.value = 1.0; // 0 dB trung tính
    masterBus.connect(warmFilter);

    src.connect(masterBus);
    src.start(0);

    const rendered = await masterOffline.startRendering();
    if (rendered && rendered.length > 512) {
      const fadeSamples = Math.min(264, Math.floor(rendered.length * 0.05));
      const ceiling = 0.7498; // -2.5 dBFS transparent peak ceiling
      for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
        const data = rendered.getChannelData(ch);
        for (let i = 0; i < data.length; i++) {
          const x = data[i];
          if (!Number.isFinite(x)) {
            data[i] = 0;
          } else if (x > ceiling) {
            data[i] = ceiling;
          } else if (x < -ceiling) {
            data[i] = -ceiling;
          }
        }
        for (let i = 0; i < fadeSamples; i++) {
          const idx = rendered.length - 1 - i;
          data[idx] *= i / fadeSamples;
        }
      }
    }
    return rendered;
  }

  getMasterPeakDb() {
    if (!this.initialized || !this.masterPeakMeter) return -Infinity;
    const val = this.masterPeakMeter.getValue();
    return Array.isArray(val) ? Math.max(...val) : Number(val);
  }

  getMasterChainSpec() {
    return {
      loudnessGainDb: 0,
      loudnessGainLinear: this.masterLoudnessGain ? this.masterLoudnessGain.gain.value : 1.0,
      warmFilterFreq: this.masterWarmFilter ? this.masterWarmFilter.frequency.value : 4800,
      warmFilterRolloff: this.masterWarmFilter ? this.masterWarmFilter.rolloff : -12,
      warmFilterQ: this.masterWarmFilter ? this.masterWarmFilter.Q.value : 0.7,
      compThreshold: this.masterComp ? this.masterComp.threshold.value : -18,
      compRatio: this.masterComp ? this.masterComp.ratio.value : 2.2,
      compAttack: this.masterComp ? this.masterComp.attack.value : 0.005,
      compRelease: this.masterComp ? this.masterComp.release.value : 0.25,
      limiterThreshold: this.masterLimiter ? this.masterLimiter.threshold.value : -2.5,
      ceilingLinear: 0.7498,
    };
  }

  getMasterOutputNode() {
    if (typeof window.Tone !== 'undefined' && typeof window.Tone.getDestination === 'function') {
      return window.Tone.getDestination();
    }
    return this.initialized ? (this.masterLimiter || this.masterComp) : null;
  }
}

export const audioEngine = new AudioEngine();
