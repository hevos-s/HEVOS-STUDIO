// ============================================================================
// rhythmTrainer.js — Phân hệ Luyện Tiết Tấu & Cảm Nhịp (Rhythm & Groove Trainer)
// 10 bài học 3 cấp độ, kim chạy 60fps, chấm sai số mili-giây, đa đầu vào (MIDI + PC + Touch)
// ============================================================================

const RHYTHM_STORAGE_KEY = 'hevos_rhythm_progress_v1';

export const RHYTHM_LESSONS = [
  // --- CẤP ĐỘ 1: NỀN TẢNG TRƯỜNG ĐỘ (CƠ BẢN) ---
  {
    id: 'r1',
    number: 1,
    level: 1,
    levelLabel: 'Cơ Bản',
    title: 'Nhịp Phách Đều 4/4 (Nốt Đen & Nốt Trắng)',
    shortTitle: 'Phách Đều 4/4',
    timeSig: '4/4',
    bars: 2,
    stepsPerBar: 16,
    totalSteps: 32,
    stepsPerBeat: 4,
    defaultBpm: 88,
    notation: '♩  ♩  ♩  ♩  |  𝅗𝅥     𝅗𝅥',
    countText: 'Ô 1: 1 · 2 · 3 · 4  |  Ô 2: 1 (2) · 3 (4)',
    application: 'Nền tảng giữ chắc nhịp nội tại (Internal Clock) để ghép nhạc cụ không bị chạy nhanh hay hụt nhịp.',
    targets: [0, 4, 8, 12, 16, 24],
    accents: [0, 16],
    rests: [20, 28],
    glyphs: { 0: '♩', 4: '♩', 8: '♩', 12: '♩', 16: '𝅗𝅥', 20: '—', 24: '𝅗𝅥', 28: '—' },
    chordMidis: [63, 67, 70, 74], // Ebmaj7
  },
  {
    id: 'r2',
    number: 2,
    level: 1,
    levelLabel: 'Cơ Bản',
    title: 'Chia Đôi Phách (Nốt Móc Đơn 1 & 2 & 3 & 4 &)',
    shortTitle: 'Chia Đôi Móc Đơn',
    timeSig: '4/4',
    bars: 1,
    stepsPerBar: 16,
    totalSteps: 16,
    stepsPerBeat: 4,
    defaultBpm: 84,
    notation: '♫  ♫  ♫  ♫',
    countText: '1 - & - 2 - & - 3 - & - 4 - &',
    application: 'Luyện đều tay giữa phách chẵn (1,2,3,4) và phách lẻ (&) — xương sống của Hi-Hat và rải Piano Pop.',
    targets: [0, 2, 4, 6, 8, 10, 12, 14],
    accents: [0, 4, 8, 12],
    rests: [],
    glyphs: { 0: '♪', 2: '♪', 4: '♪', 6: '♪', 8: '♪', 10: '♪', 12: '♪', 14: '♪' },
    chordMidis: [60, 63, 67, 70], // Cm7
  },
  {
    id: 'r3',
    number: 3,
    level: 1,
    levelLabel: 'Cơ Bản',
    title: 'Kiểm Soát Khoảng Lặng (Dấu Lặng Đen & Lặng Đơn)',
    shortTitle: 'Kiểm Soát Dấu Lặng',
    timeSig: '4/4',
    bars: 1,
    stepsPerBar: 16,
    totalSteps: 16,
    stepsPerBeat: 4,
    defaultBpm: 84,
    notation: '♩   ♩   𝄾  ♪   ♩  𝄾',
    countText: '1 · 2 · (nghỉ) & · 4 · (nghỉ)',
    application: 'Biết lúc nào KHÔNG ĐƯỢC GÕ giúp bản phối có khoảng thở và câu hát không bị dính bết.',
    targets: [0, 4, 10, 12],
    accents: [0, 12],
    rests: [8, 14],
    glyphs: { 0: '♩', 4: '♩', 8: '𝄽', 10: '♪', 12: '♩', 14: '𝄾' },
    chordMidis: [68, 72, 75, 79], // Abmaj7
  },

  // --- CẤP ĐỘ 2: ĐẢO PHÁCH & ĐỆM HÁT PIANO (TRUNG CẤP) ---
  {
    id: 'r4',
    number: 4,
    level: 2,
    levelLabel: 'Trung Cấp',
    title: 'Nốt Đen Chấm Dôi (Dotted Quarter Groove)',
    shortTitle: 'Đen Chấm Dôi',
    timeSig: '4/4',
    bars: 1,
    stepsPerBar: 16,
    totalSteps: 16,
    stepsPerBeat: 4,
    defaultBpm: 86,
    notation: '♩.   ♪.   ♪   ♩   ♩',
    countText: '1 · · a · · 2& · 3 · 4',
    application: 'Tiết tấu đệm piano Pop Ballad & Indie kinh điển tạo độ kéo dãn mềm mại.',
    targets: [0, 3, 6, 8, 12],
    accents: [0, 6, 12],
    rests: [10],
    glyphs: { 0: '♩.', 3: '♪', 6: '♪', 8: '♩', 10: '𝄾', 12: '♩' },
    chordMidis: [65, 68, 72, 75], // Fm7
  },
  {
    id: 'r5',
    number: 5,
    level: 2,
    levelLabel: 'Trung Cấp',
    title: 'Đảo Phách Đệm Hát Quốc Dân (1 – 2& – 3)',
    shortTitle: 'Đệm Hát Quốc Dân',
    timeSig: '4/4',
    bars: 1,
    stepsPerBar: 16,
    totalSteps: 16,
    stepsPerBeat: 4,
    defaultBpm: 82,
    notation: '𝅗𝅥   (𝄾)  ♪   𝅗𝅥   𝄽',
    countText: '1 · (2) · & · 3 · (thở phách 4)',
    application: 'Khớp trực tiếp với kiểu "Đệm Hát Quốc Dân (1 – 2& – 3)" bên Sáng tác Beat — nhấn bước 1, 7, 9 và chừa phách 4 cho giọng hát.',
    targets: [0, 6, 8],
    accents: [0, 8],
    rests: [4, 12],
    glyphs: { 0: '𝅗𝅥', 4: '𝄾', 6: '♪', 8: '𝅗𝅥', 12: '𝄽' },
    chordMidis: [63, 67, 70, 74], // Ebmaj7
  },
  {
    id: 'r6',
    number: 6,
    level: 2,
    levelLabel: 'Trung Cấp',
    title: 'Nhịp 3/4 Waltz & Nhịp 6/8 Ballad Lơi',
    shortTitle: 'Nhịp 3/4 & 6/8 Lơi',
    timeSig: '6/8',
    bars: 1,
    stepsPerBar: 12,
    totalSteps: 12,
    stepsPerBeat: 4,
    defaultBpm: 92,
    notation: '♪  ♪  ♪  |  ♩   𝄾  ♪',
    countText: '1 - 2 - 3  |  4 - (5 nghỉ) - 6',
    application: 'Cảm nhận trọng âm kép của nhịp 6/8 Ballad dập dìu (mạnh phách 1 và phách 4).',
    targets: [0, 2, 4, 6, 10],
    accents: [0, 6],
    rests: [8],
    glyphs: { 0: '♪', 2: '♪', 4: '♪', 6: '♩', 8: '𝄾', 10: '♪' },
    chordMidis: [68, 72, 75, 79], // Abmaj7
  },

  // --- CẤP ĐỘ 3: GROOVE HIỆN ĐẠI, R&B & AFROBEATS (NÂNG CAO) ---
  {
    id: 'r7',
    number: 7,
    level: 3,
    levelLabel: 'Nâng Cao',
    title: 'Trục Backbeat Pop / R&B (Phách 2 & 4 Chắc Nịch)',
    shortTitle: 'Backbeat Pop / R&B',
    timeSig: '4/4',
    bars: 1,
    stepsPerBar: 16,
    totalSteps: 16,
    stepsPerBeat: 4,
    defaultBpm: 92,
    notation: '♩   ♩>  𝄾 ♪  ♪  ♩>',
    countText: '1 · 2 (BACKBEAT) · a · 3& · 4 (BACKBEAT)',
    application: 'Tập trung lực sắc nét vào phách 2 và phách 4 (bước 5, 13) giúp tiếng Snare/Clap và tay phải Piano bật hẳn lên.',
    targets: [0, 4, 7, 10, 12],
    accents: [4, 12],
    rests: [8],
    glyphs: { 0: '♩', 4: '♩>', 7: '♬', 8: '𝄾', 10: '♪', 12: '♩>' },
    chordMidis: [70, 74, 77, 80], // Bb7
  },
  {
    id: 'r8',
    number: 8,
    level: 3,
    levelLabel: 'Nâng Cao',
    title: 'Tiết Tấu Afrobeats / Tresillo Lệch Phách',
    shortTitle: 'Afrobeats / Tresillo',
    timeSig: '4/4',
    bars: 1,
    stepsPerBar: 16,
    totalSteps: 16,
    stepsPerBeat: 4,
    defaultBpm: 104,
    notation: '♪.  ♪.  ♩   (𝄾)  ♬  ♪',
    countText: '1 · a · 2& · (3) a · 4&',
    application: 'Chìa khóa của dòng Afrobeats & Dancehall V-Pop (bước 1, 4, 7, 12, 15) tạo độ nảy cuốn hút mà không cần đánh nhiều.',
    targets: [0, 3, 6, 11, 14],
    accents: [0, 3, 11],
    rests: [8, 12],
    glyphs: { 0: '♩.', 3: '♬', 6: '♪', 8: '𝄽', 11: '♬', 12: '𝄾', 14: '♪' },
    chordMidis: [60, 63, 67, 70], // Cm7
  },
  {
    id: 'r9',
    number: 9,
    level: 3,
    levelLabel: 'Nâng Cao',
    title: 'Chạy Nốt Móc Kép 16th-Note & Nhấn Trọng Âm',
    shortTitle: 'Chạy Móc Kép 16th',
    timeSig: '4/4',
    bars: 1,
    stepsPerBar: 16,
    totalSteps: 16,
    stepsPerBeat: 4,
    defaultBpm: 76,
    notation: '♬♬>  ♪ ♬   ♬♬>  ♪ ♪',
    countText: '1-e-&-a · 2-&-a · 3-e-&-a · 4-&',
    application: 'Rèn độ đều ngón ở lưới 1/16 cho câu fill piano, guitar funk và Hi-Hat Trap.',
    targets: [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 14],
    accents: [0, 4, 8, 12],
    rests: [5, 13],
    glyphs: { 0: '♬>', 1: '♬', 2: '♬', 3: '♬', 4: '♪>', 5: '𝄾', 6: '♬', 7: '♬', 8: '♬>', 9: '♬', 10: '♬', 11: '♬', 12: '♪>', 14: '♪' },
    chordMidis: [63, 67, 70, 74], // Ebmaj7
  },
  {
    id: 'r10',
    number: 10,
    level: 3,
    levelLabel: 'Nâng Cao',
    title: 'Liên Ba (Triplets) & Cảm Giác Swing R&B',
    shortTitle: 'Liên Ba & Swing R&B',
    timeSig: '12/8 Swing',
    bars: 1,
    stepsPerBar: 12,
    totalSteps: 12,
    stepsPerBeat: 3,
    defaultBpm: 84,
    notation: '³[♩  ♪]  ³[♩  ♪]  ³[♩  ♪]  ³[♩  ♪]',
    countText: '1 · (trip) · let  |  2 · (trip) · let  |  3 · (trip) · let  |  4 · (trip) · let',
    application: 'Làm chủ độ lơi laid-back Swing (bỏ bước giữa liên ba) — linh hồn của Contemporary R&B, Neo-Soul và K-R&B.',
    targets: [0, 2, 3, 5, 6, 8, 9, 11],
    accents: [0, 3, 6, 9],
    rests: [1, 4, 7, 10],
    glyphs: { 0: '♩', 1: '𝄾', 2: '♪', 3: '♩', 4: '𝄾', 5: '♪', 6: '♩', 7: '𝄾', 8: '♪', 9: '♩', 10: '𝄾', 11: '♪' },
    chordMidis: [65, 68, 72, 75], // Fm7
  },
];

export function gradeRhythmTap(errMs) {
  if (!Number.isFinite(errMs)) {
    return { tier: 'miss', label: 'Trượt / Dư Nhịp', deltaText: 'Ngoài nhịp', score: 0, keepCombo: false, colorClass: 'is-miss' };
  }
  const absErr = Math.abs(errMs);
  const rounded = Math.round(errMs);
  const deltaText =
    absErr < 4
      ? 'Chính xác 0ms'
      : rounded < 0
        ? `Sớm ${rounded}ms`
        : `Trễ +${rounded}ms`;

  if (absErr <= 28) {
    return { tier: 'perfect', label: 'Chuẩn Tuyệt Đối', deltaText, score: 100, keepCombo: true, colorClass: 'is-perfect' };
  }
  if (absErr <= 60) {
    return { tier: 'good', label: 'Tốt', deltaText, score: 75, keepCombo: true, colorClass: 'is-good' };
  }
  if (absErr <= 100) {
    return { tier: 'warn', label: 'Hơi Lệch', deltaText, score: 40, keepCombo: false, colorClass: 'is-warn' };
  }
  return { tier: 'miss', label: 'Trượt / Dư Nhịp', deltaText, score: 0, keepCombo: false, colorClass: 'is-miss' };
}

export function loadRhythmProgress() {
  try {
    const raw = localStorage.getItem(RHYTHM_STORAGE_KEY);
    if (!raw) return { records: {}, lastLessonId: 'r1' };
    const parsed = JSON.parse(raw);
    return {
      records: parsed && typeof parsed.records === 'object' && parsed.records ? parsed.records : {},
      lastLessonId: parsed && typeof parsed.lastLessonId === 'string' ? parsed.lastLessonId : 'r1',
    };
  } catch (_) {
    return { records: {}, lastLessonId: 'r1' };
  }
}

export function saveRhythmRecord(lessonId, { accuracyPct = 0, avgAbsMs = 0, maxCombo = 0 } = {}) {
  const cur = loadRhythmProgress();
  const prev = cur.records[lessonId] || {};
  const bestAccuracy = Math.max(Number(prev.bestAccuracy) || 0, Math.round(accuracyPct));
  const bestCombo = Math.max(Number(prev.bestCombo) || 0, Math.round(maxCombo));
  const bestAvgMs =
    prev.bestAvgMs !== undefined && Number.isFinite(Number(prev.bestAvgMs)) && avgAbsMs > 0
      ? Math.min(Number(prev.bestAvgMs), Math.round(avgAbsMs))
      : Math.round(avgAbsMs);

  cur.records[lessonId] = {
    bestAccuracy,
    bestCombo,
    bestAvgMs,
    completed: bestAccuracy >= 75 || Boolean(prev.completed),
    updatedAt: Date.now(),
  };
  cur.lastLessonId = lessonId;
  try {
    localStorage.setItem(RHYTHM_STORAGE_KEY, JSON.stringify(cur));
  } catch (_) {}
  return cur;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getStepBeatSubLabel(lesson, idx) {
  if (lesson.stepsPerBeat === 3) {
    const beat = Math.floor(idx / 3) + 1;
    const sub = idx % 3;
    return sub === 0 ? String(beat) : sub === 1 ? 'trip' : 'let';
  }
  const localIdx = idx % lesson.stepsPerBar;
  const sub = localIdx % 4;
  if (lesson.timeSig === '6/8') {
    const eighth = Math.floor(localIdx / 2) + 1;
    return localIdx % 2 === 0 ? String(eighth) : '&';
  }
  const beat = Math.floor(localIdx / 4) + 1;
  return sub === 0 ? String(beat) : sub === 1 ? 'e' : sub === 2 ? '&' : 'a';
}

export class RhythmTrainer {
  constructor(mountEl, { audioEngine, onProgressChange = null } = {}) {
    this.mount = mountEl;
    this.audio = audioEngine;
    this.onProgressChange = typeof onProgressChange === 'function' ? onProgressChange : null;

    const prog = loadRhythmProgress();
    const initial = RHYTHM_LESSONS.find((l) => l.id === prog.lastLessonId) || RHYTHM_LESSONS[0];

    this.lesson = initial;
    this.bpm = initial.defaultBpm;
    this.metronomeOn = true;
    this.mode = 'loop'; // 'loop' | 'exam'
    this.soundMode = 'rimshot'; // 'rimshot' | 'piano'

    // Trạng thái chạy
    this.phase = 'idle'; // 'idle' | 'demo' | 'countin' | 'running' | 'summary'
    this._rafId = null;
    this._countInTimers = [];
    this._runStartMs = 0;
    this._lastBeatTick = -1;
    this._lastDemoStep = -1;
    this._checkedCycleUpTo = 0;

    // Dữ liệu chấm điểm lượt luyện hiện tại
    this._matchedTargetKeys = new Set();
    this._missedTargetKeys = new Set();
    this._tapMarks = []; // [{ fracPos, tier, colorClass, atMs }]
    this._scoreSum = 0;
    this._attemptCount = 0;
    this._absErrors = [];
    this._combo = 0;
    this._maxCombo = 0;
    this._perfectCount = 0;
    this._goodCount = 0;
    this._warnCount = 0;
    this._missCount = 0;
    this._lastFeedback = null;
    this._summaryData = null;

    this._onKeyDown = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;

      const key = String(e.key || '').toLowerCase();
      if (e.code === 'Space' || key === 'j' || key === 'k') {
        e.preventDefault();
        this.handleTap('keyboard', 0.88);
      }
    };
    window.addEventListener('keydown', this._onKeyDown);

    this.render();
  }

  destroy() {
    this.stop();
    if (this._onKeyDown) {
      window.removeEventListener('keydown', this._onKeyDown);
      this._onKeyDown = null;
    }
  }

  selectLesson(lessonId) {
    const found = RHYTHM_LESSONS.find((l) => l.id === lessonId);
    if (!found) return;
    this.stop();
    this.lesson = found;
    this.bpm = found.defaultBpm;
    this._resetStats();
    this._summaryData = null;
    this.render();
  }

  _getStepMs() {
    const div = this.lesson.stepsPerBeat === 3 ? 3 : 4;
    return 60000 / Math.max(55, Math.min(150, this.bpm)) / div;
  }

  _getCycleSteps() {
    return this.lesson.totalSteps;
  }

  _getExamCycles() {
    return this.lesson.bars >= 2 ? 2 : 4; // Đủ 4 ô nhịp chuẩn cho phần Thi Chấm Điểm
  }

  _resetStats() {
    this._matchedTargetKeys.clear();
    this._missedTargetKeys.clear();
    this._tapMarks = [];
    this._scoreSum = 0;
    this._attemptCount = 0;
    this._absErrors = [];
    this._combo = 0;
    this._maxCombo = 0;
    this._perfectCount = 0;
    this._goodCount = 0;
    this._warnCount = 0;
    this._missCount = 0;
    this._lastFeedback = null;
  }

  stop() {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    this._countInTimers.forEach((id) => clearTimeout(id));
    this._countInTimers = [];
    const wasRunning = this.phase === 'running';
    if (wasRunning && this._attemptCount >= 3) {
      this._persistCurrentBest();
    }
    this.phase = 'idle';
    this._syncRunningButtonsUI();
    this._updatePlayheadPct(0, false);
  }

  _persistCurrentBest() {
    if (this._attemptCount <= 0) return;
    const accPct = Math.round(this._scoreSum / this._attemptCount);
    const avgAbs =
      this._absErrors.length > 0
        ? Math.round(this._absErrors.reduce((a, b) => a + b, 0) / this._absErrors.length)
        : 0;
    saveRhythmRecord(this.lesson.id, {
      accuracyPct: accPct,
      avgAbsMs: avgAbs,
      maxCombo: this._maxCombo,
    });
    if (this.onProgressChange) this.onProgressChange();
    this._refreshLessonProgressBadges();
  }

  startDemo() {
    if (this.phase === 'demo') {
      this.stop();
      return;
    }
    this.stop();
    this.audio.unlockSync();
    this.phase = 'demo';
    this._runStartMs = performance.now();
    this._lastBeatTick = -1;
    this._lastDemoStep = -1;
    this._syncRunningButtonsUI();
    this._updateFeedbackBanner({
      tier: 'info',
      label: 'Đang nghe mẫu AI',
      deltaText: `BPM ${this.bpm} · Nghe 2 vòng rồi bấm Bắt Đầu Luyện`,
    });
    this._loopFrame();
  }

  startPractice() {
    if (this.phase === 'running' || this.phase === 'countin') {
      this.stop();
      return;
    }
    this.stop();
    this.audio.unlockSync();
    this._resetStats();
    this._summaryData = null;
    this._renderSummaryOverlay();
    this._clearGridMarksUI();
    this._updateStatsHud();

    this.phase = 'countin';
    this._syncRunningButtonsUI();

    const beatStepInterval = this.lesson.stepsPerBeat === 3 ? 3 : this.lesson.timeSig === '6/8' ? 2 : 4;
    const countBeats = this.lesson.timeSig === '6/8' ? 6 : 4;
    const stepMs = this._getStepMs();
    const clickMs = stepMs * beatStepInterval;

    for (let i = 0; i < countBeats; i++) {
      const tid = setTimeout(() => {
        if (this.phase !== 'countin') return;
        this.audio.playRhythmMetronome(i === 0);
        this._updateFeedbackBanner({
          tier: 'countin',
          label: `Đếm vào: ${countBeats - i}`,
          deltaText: 'Chuẩn bị gõ ngay sau nhịp 1!',
        });
      }, Math.round(i * clickMs));
      this._countInTimers.push(tid);
    }

    const startTid = setTimeout(() => {
      if (this.phase !== 'countin') return;
      this.phase = 'running';
      this._runStartMs = performance.now();
      this._lastBeatTick = -1;
      this._checkedCycleUpTo = 0;
      this._syncRunningButtonsUI();
      this._updateFeedbackBanner({
        tier: 'info',
        label: 'Bắt đầu gõ nhịp!',
        deltaText: 'Space / J / K / Đàn MIDI / PAD GÕ NHỊP',
      });
      this._loopFrame();
    }, Math.round(countBeats * clickMs));
    this._countInTimers.push(startTid);
  }

  _loopFrame() {
    if (this.phase !== 'demo' && this.phase !== 'running') return;
    const nowMs = performance.now();
    const stepMs = this._getStepMs();
    const cycleSteps = this._getCycleSteps();
    const cycleMs = cycleSteps * stepMs;
    const elapsedMs = Math.max(0, nowMs - this._runStartMs);
    const cycleIdx = Math.floor(elapsedMs / cycleMs);
    const inCycleMs = elapsedMs % cycleMs;
    const stepFloat = inCycleMs / stepMs;

    // Cập nhật kim chạy 60fps
    this._updatePlayheadPct((stepFloat / cycleSteps) * 100, true);

    // Phát Metronome nền (trong chế độ Luyện khi bật, hoặc nhẹ ở Demo)
    const metroSub = this.lesson.stepsPerBeat === 3 ? 3 : this.lesson.timeSig === '6/8' ? 2 : 4;
    const absMetroIdx = Math.floor(elapsedMs / (stepMs * metroSub));
    if (absMetroIdx > this._lastBeatTick) {
      this._lastBeatTick = absMetroIdx;
      if (this.metronomeOn) {
        const isBarDownbeat = (absMetroIdx * metroSub) % this.lesson.stepsPerBar === 0;
        this.audio.playRhythmMetronome(isBarDownbeat);
      }
    }

    if (this.phase === 'demo') {
      if (cycleIdx >= 2) {
        this.stop();
        this._updateFeedbackBanner({
          tier: 'info',
          label: 'Đã nghe xong mẫu AI',
          deltaText: 'Bấm Bắt Đầu Luyện để tự gõ & chấm điểm',
        });
        return;
      }
      const absStep = Math.floor(elapsedMs / stepMs);
      if (absStep > this._lastDemoStep) {
        this._lastDemoStep = absStep;
        const localStep = absStep % cycleSteps;
        if (this.lesson.targets.includes(localStep)) {
          const isAccent = this.lesson.accents.includes(localStep);
          this.audio.playRhythmTap({
            soundMode: this.soundMode,
            accent: isAccent,
            velocity: isAccent ? 0.9 : 0.72,
            chordMidis: this.lesson.chordMidis,
          });
          this._flashStepCell(localStep);
        }
      }
      this._rafId = requestAnimationFrame(() => this._loopFrame());
      return;
    }

    // Kiểm tra chế độ Thi kết thúc sau examCycles ô
    if (this.mode === 'exam' && cycleIdx >= this._getExamCycles()) {
      this._finishExam();
      return;
    }

    // Dọn vạch tap ở vòng cũ khi vừa bước sang vòng mới trong chế độ Lặp
    if (this.mode === 'loop' && cycleIdx > this._checkedCycleUpTo) {
      this._checkedCycleUpTo = cycleIdx;
      this._tapMarks = this._tapMarks.filter((m) => nowMs - m.atMs < cycleMs * 0.85);
      this._renderTapMarks();
      if (this._attemptCount >= 3) {
        this._persistCurrentBest();
      }
    }

    // Kiểm tra nốt bị bỏ lỡ (quá cửa sổ +110ms)
    const missWindowMs = 110;
    const minCheckCycle = Math.max(0, cycleIdx - 1);
    for (let c = minCheckCycle; c <= cycleIdx; c++) {
      for (const tStep of this.lesson.targets) {
        const key = `${c}:${tStep}`;
        if (this._matchedTargetKeys.has(key) || this._missedTargetKeys.has(key)) continue;
        const targetMs = (c * cycleSteps + tStep) * stepMs;
        if (elapsedMs - targetMs > missWindowMs) {
          this._missedTargetKeys.add(key);
          this._missCount += 1;
          this._attemptCount += 1;
          this._combo = 0;
          this._flashMissedStep(tStep);
          this._updateFeedbackBanner({
            tier: 'miss',
            label: 'Bỏ lỡ nhịp!',
            deltaText: `Bước ${tStep + 1} chưa kịp gõ`,
          });
          this._updateStatsHud();
        }
      }
    }

    this._rafId = requestAnimationFrame(() => this._loopFrame());
  }

  _finishExam() {
    if (this._rafId !== null) {
      cancelAnimationFrame(this._rafId);
      this._rafId = null;
    }
    const totalExpected = this._getExamCycles() * this.lesson.targets.length;
    const denom = Math.max(1, this._attemptCount, totalExpected);
    const accPct = Math.round(this._scoreSum / denom);
    const avgAbs =
      this._absErrors.length > 0
        ? Math.round(this._absErrors.reduce((a, b) => a + b, 0) / this._absErrors.length)
        : 0;

    saveRhythmRecord(this.lesson.id, {
      accuracyPct: accPct,
      avgAbsMs: avgAbs,
      maxCombo: this._maxCombo,
    });
    if (this.onProgressChange) this.onProgressChange();

    this._summaryData = {
      accuracyPct: accPct,
      avgAbsMs: avgAbs,
      maxCombo: this._maxCombo,
      perfect: this._perfectCount,
      good: this._goodCount,
      warn: this._warnCount,
      miss: this._missCount,
      passed: accPct >= 75,
    };
    this.phase = 'summary';
    this._updatePlayheadPct(0, false);
    this._syncRunningButtonsUI();
    this._refreshLessonProgressBadges();
    this._renderSummaryOverlay();
  }

  handleTap(source = 'pad', velocity = 0.88) {
    // Audio-First: phát âm thanh ngay dòng đầu tiên với Tone.immediate()!
    this.audio.playRhythmTap({
      soundMode: this.soundMode,
      accent: this._combo > 0 && this._combo % 4 === 0,
      velocity,
      chordMidis: this.lesson.chordMidis,
    });

    // Nháy nút PAD ngay lập tức (hoặc qua RAF)
    requestAnimationFrame(() => {
      const pad = this.mount?.querySelector('#btn-rhythm-pad');
      if (pad) {
        pad.classList.add('is-hit');
        setTimeout(() => pad.classList.remove('is-hit'), 95);
      }
    });

    if (this.phase !== 'running') {
      // Cho phép gõ thử tự do nghe tiếng kể cả khi chưa bấm Bắt Đầu
      return;
    }

    const nowMs = performance.now();
    const stepMs = this._getStepMs();
    const cycleSteps = this._getCycleSteps();
    const cycleMs = cycleSteps * stepMs;
    const elapsedMs = Math.max(0, nowMs - this._runStartMs);
    const cycleIdx = Math.floor(elapsedMs / cycleMs);
    const fracPos = ((elapsedMs % cycleMs) / cycleMs) * 100;

    // Tìm target gần nhất chưa ghép trong cửa sổ vòng [cycleIdx-1 .. cycleIdx+1]
    let bestCandidate = null;
    const examLimit = this.mode === 'exam' ? this._getExamCycles() : Infinity;

    for (let c = Math.max(0, cycleIdx - 1); c <= cycleIdx + 1; c++) {
      if (c >= examLimit) continue;
      for (const tStep of this.lesson.targets) {
        const key = `${c}:${tStep}`;
        if (this._matchedTargetKeys.has(key) || this._missedTargetKeys.has(key)) continue;
        const targetMs = (c * cycleSteps + tStep) * stepMs;
        const errMs = elapsedMs - targetMs;
        if (Math.abs(errMs) <= 135) {
          if (!bestCandidate || Math.abs(errMs) < Math.abs(bestCandidate.errMs)) {
            bestCandidate = { key, tStep, errMs };
          }
        }
      }
    }

    let graded;
    if (bestCandidate) {
      graded = gradeRhythmTap(bestCandidate.errMs);
      this._matchedTargetKeys.add(bestCandidate.key);
      this._absErrors.push(Math.abs(bestCandidate.errMs));
      if (graded.tier === 'perfect') this._perfectCount += 1;
      else if (graded.tier === 'good') this._goodCount += 1;
      else if (graded.tier === 'warn') this._warnCount += 1;
      else this._missCount += 1;
    } else {
      graded = {
        tier: 'miss',
        label: 'Gõ Dư / Vào Dấu Lặng',
        deltaText: 'Nghỉ ở vị trí này',
        score: 0,
        keepCombo: false,
        colorClass: 'is-miss',
      };
      this._missCount += 1;
    }

    this._attemptCount += 1;
    this._scoreSum += graded.score;
    if (graded.keepCombo) {
      this._combo += 1;
      this._maxCombo = Math.max(this._maxCombo, this._combo);
    } else {
      this._combo = 0;
    }
    this._lastFeedback = graded;

    this._tapMarks.push({
      fracPos: Math.max(0, Math.min(99.5, fracPos)),
      tier: graded.tier,
      colorClass: graded.colorClass,
      atMs: nowMs,
    });
    if (this._tapMarks.length > 48) {
      this._tapMarks.shift();
    }

    requestAnimationFrame(() => {
      if (bestCandidate) {
        this._flashStepCell(bestCandidate.tStep, graded.colorClass);
      }
      this._renderTapMarks();
      this._updateFeedbackBanner(graded);
      this._updateStatsHud();
    });
    void source;
  }

  _updatePlayheadPct(pct, visible) {
    const head = this.mount?.querySelector('#rhythm-playhead');
    if (!head) return;
    head.style.opacity = visible ? '1' : '0';
    head.style.left = `${Math.max(0, Math.min(100, pct)).toFixed(2)}%`;
  }

  _flashStepCell(stepIdx, extraCls = 'is-lit') {
    const cell = this.mount?.querySelector(`.rhythm-step-cell[data-rstep="${stepIdx}"]`);
    if (!cell) return;
    cell.classList.add('is-lit', extraCls);
    setTimeout(() => {
      cell.classList.remove('is-lit', 'is-perfect', 'is-good', 'is-warn', 'is-miss');
    }, 175);
  }

  _flashMissedStep(stepIdx) {
    const cell = this.mount?.querySelector(`.rhythm-step-cell[data-rstep="${stepIdx}"]`);
    if (!cell) return;
    cell.classList.add('is-miss');
    setTimeout(() => cell.classList.remove('is-miss'), 240);
  }

  _clearGridMarksUI() {
    const marksEl = this.mount?.querySelector('#rhythm-tap-marks');
    if (marksEl) marksEl.innerHTML = '';
  }

  _renderTapMarks() {
    const marksEl = this.mount?.querySelector('#rhythm-tap-marks');
    if (!marksEl) return;
    marksEl.innerHTML = this._tapMarks
      .map(
        (m) =>
          `<span class="rhythm-tap-tick ${m.colorClass}" style="left: ${m.fracPos.toFixed(2)}%"></span>`
      )
      .join('');
  }

  _updateFeedbackBanner(fb) {
    const el = this.mount?.querySelector('#rhythm-feedback-banner');
    const lblEl = this.mount?.querySelector('#rhythm-fb-label');
    const detEl = this.mount?.querySelector('#rhythm-fb-delta');
    if (!el || !lblEl || !detEl || !fb) return;
    el.className = `rhythm-feedback-banner ${fb.colorClass || `is-${fb.tier || 'info'}`}`;
    lblEl.textContent = fb.label;
    detEl.textContent = fb.deltaText || '';
  }

  _updateStatsHud() {
    const accEl = this.mount?.querySelector('#rhythm-stat-acc');
    const avgEl = this.mount?.querySelector('#rhythm-stat-avg');
    const comboEl = this.mount?.querySelector('#rhythm-stat-combo');

    const accPct = this._attemptCount > 0 ? Math.round(this._scoreSum / this._attemptCount) : 100;
    const avgAbs =
      this._absErrors.length > 0
        ? Math.round(this._absErrors.reduce((a, b) => a + b, 0) / this._absErrors.length)
        : 0;

    if (accEl) accEl.textContent = `${this._attemptCount > 0 ? accPct : 0}%`;
    if (avgEl) avgEl.textContent = `±${avgAbs}ms`;
    if (comboEl) comboEl.textContent = `${this._combo} (Max ${this._maxCombo})`;
  }

  _syncRunningButtonsUI() {
    const startBtn = this.mount?.querySelector('#btn-rhythm-start');
    const demoBtn = this.mount?.querySelector('#btn-rhythm-demo');
    if (startBtn) {
      const active = this.phase === 'running' || this.phase === 'countin';
      startBtn.textContent = active ? 'Dừng Luyện' : 'Bắt Đầu Luyện';
      startBtn.classList.toggle('is-active', active);
    }
    if (demoBtn) {
      const demoOn = this.phase === 'demo';
      demoBtn.textContent = demoOn ? 'Dừng Mẫu' : 'Nghe Mẫu AI';
      demoBtn.classList.toggle('active', demoOn);
    }
  }

  _refreshLessonProgressBadges() {
    const prog = loadRhythmProgress();
    this.mount?.querySelectorAll('[data-rhythm-lesson]').forEach((btn) => {
      const id = btn.dataset.rhythmLesson;
      const rec = prog.records[id];
      const badge = btn.querySelector('.rhythm-lesson-best');
      if (badge) {
        badge.textContent = rec && rec.bestAccuracy > 0 ? `${rec.bestAccuracy}%` : 'Mới';
        badge.classList.toggle('is-done', Boolean(rec && rec.completed));
      }
      btn.classList.toggle('is-completed', Boolean(rec && rec.completed));
    });
  }

  _renderSummaryOverlay() {
    const box = this.mount?.querySelector('#rhythm-summary-card');
    if (!box) return;
    if (!this._summaryData) {
      box.classList.add('hidden');
      box.innerHTML = '';
      return;
    }
    const s = this._summaryData;
    box.classList.remove('hidden');
    box.innerHTML = `
      <div class="rhythm-summary-head">
        <strong>${s.passed ? '🎉 Hoàn thành bài thi xuất sắc!' : '💪 Hoàn thành lượt thi — Luyện thêm để đạt >= 75%'}</strong>
        <button type="button" id="btn-rhythm-retry" class="btn btn-cyan-solid btn-xs">Thi Lại Ngay</button>
      </div>
      <div class="rhythm-summary-metrics">
        <span>Độ chính xác: <strong class="mono-val">${s.accuracyPct}%</strong></span>
        <span>Sai số TB: <strong class="mono-val">±${s.avgAbsMs}ms</strong></span>
        <span>Combo cao nhất: <strong class="mono-val">${s.maxCombo}</strong></span>
        <span>Chuẩn / Tốt / Lệch / Trượt: <strong class="mono-val">${s.perfect} / ${s.good} / ${s.warn} / ${s.miss}</strong></span>
      </div>
    `;
    box.querySelector('#btn-rhythm-retry')?.addEventListener('click', () => {
      this.startPractice();
    });
  }

  render() {
    if (!this.mount) return;
    const prog = loadRhythmProgress();
    const cur = this.lesson;
    const targetSet = new Set(cur.targets);
    const accentSet = new Set(cur.accents);
    const restSet = new Set(cur.rests);

    const levels = [
      { level: 1, title: 'Cấp độ 1 · Nền Tảng Trường Độ (Cơ Bản)' },
      { level: 2, title: 'Cấp độ 2 · Đảo Phách & Đệm Hát Piano (Trung Cấp)' },
      { level: 3, title: 'Cấp độ 3 · Groove Hiện Đại, R&B & Afrobeats (Nâng Cao)' },
    ];

    const lessonsListHtml = levels
      .map((grp) => {
        const items = RHYTHM_LESSONS.filter((l) => l.level === grp.level)
          .map((l) => {
            const rec = prog.records[l.id];
            const bestTxt = rec && rec.bestAccuracy > 0 ? `${rec.bestAccuracy}%` : 'Mới';
            const isSel = l.id === cur.id;
            const isDone = Boolean(rec && rec.completed);
            return `
              <button type="button" class="rhythm-lesson-btn${isSel ? ' active' : ''}${isDone ? ' is-completed' : ''}" data-rhythm-lesson="${l.id}">
                <div class="rl-btn-left">
                  <span class="rl-num mono-val">B${l.number}</span>
                  <span class="rl-title">${escapeHtml(l.shortTitle)}</span>
                </div>
                <span class="rhythm-lesson-best mono-val${isDone ? ' is-done' : ''}">${bestTxt}</span>
              </button>
            `;
          })
          .join('');
        return `
          <div class="rhythm-level-group">
            <div class="rhythm-level-heading">${escapeHtml(grp.title)}</div>
            <div class="rhythm-level-items">${items}</div>
          </div>
        `;
      })
      .join('');

    const stepsHtml = Array.from({ length: cur.totalSteps }, (_, idx) => {
      const isTarget = targetSet.has(idx);
      const isAccent = accentSet.has(idx);
      const isRest = restSet.has(idx);
      const isBeatStart = idx % cur.stepsPerBeat === 0;
      const isBarSplit = idx > 0 && idx % cur.stepsPerBar === 0;
      const subLbl = getStepBeatSubLabel(cur, idx);
      const glyph = cur.glyphs?.[idx] || (isTarget ? '●' : isRest ? '𝄾' : '');
      const cls = [
        'rhythm-step-cell',
        isTarget ? 'is-target' : '',
        isAccent ? 'is-accent' : '',
        isRest ? 'is-rest' : '',
        isBeatStart ? 'is-beat-start' : '',
        isBarSplit ? 'is-bar-split' : '',
      ]
        .filter(Boolean)
        .join(' ');

      return `
        <div class="${cls}" data-rstep="${idx}">
          <span class="rstep-sub mono-val">${escapeHtml(subLbl)}</span>
          <span class="rstep-dot">${isTarget ? (isAccent ? '★' : '●') : isRest ? '𝄾' : '·'}</span>
          <span class="rstep-glyph">${escapeHtml(glyph)}</span>
        </div>
      `;
    }).join('');

    this.mount.innerHTML = `
      <div class="rhythm-shell">
        <aside class="rhythm-lessons-panel" aria-label="10 bài luyện tiết tấu 3 cấp độ">
          <div class="rhythm-panel-head">
            <span class="rhythm-kicker">LUYỆN TIẾT TẤU &amp; CẢM NHỊP</span>
            <strong>10 Bài Thực Chiến (3 Cấp Độ)</strong>
          </div>
          ${lessonsListHtml}
        </aside>

        <section class="rhythm-stage-card" aria-label="Băng chuyền luyện nhịp và chấm điểm mili-giây">
          <div class="rhythm-lesson-meta">
            <div class="rhythm-meta-top">
              <span class="rhythm-level-pill">Cấp ${cur.level} · ${escapeHtml(cur.levelLabel)} · ${escapeHtml(cur.timeSig)}</span>
              <span class="rhythm-best-pill mono-val">Kỷ lục: ${prog.records[cur.id]?.bestAccuracy ? `${prog.records[cur.id].bestAccuracy}% (±${prog.records[cur.id].bestAvgMs || 0}ms)` : 'Chưa có'}</span>
            </div>
            <h2 class="rhythm-lesson-title">Bài ${cur.number}: ${escapeHtml(cur.title)}</h2>
            <div class="rhythm-guides-row">
              <span class="rguide-chip"><strong>Ký hiệu:</strong> <span class="mono-val">${escapeHtml(cur.notation)}</span></span>
              <span class="rguide-chip"><strong>Đếm miệng:</strong> <span class="mono-val">${escapeHtml(cur.countText)}</span></span>
            </div>
            <p class="rhythm-app-note">${escapeHtml(cur.application)}</p>
          </div>

          <div class="rhythm-toolbar">
            <div class="rhythm-tb-group">
              <button type="button" id="btn-rhythm-demo" class="btn btn-indigo-outline btn-xs">Nghe Mẫu AI</button>
              <button type="button" id="btn-rhythm-start" class="btn btn-cyan-solid btn-xs">Bắt Đầu Luyện</button>
            </div>

            <div class="rhythm-tb-group">
              <label class="rhythm-bpm-ctrl">
                <span class="inline-label">BPM <strong id="rhythm-bpm-val" class="mono-val">${this.bpm}</strong></span>
                <input type="range" id="rhythm-bpm-slider" class="studio-range" min="60" max="140" value="${this.bpm}" aria-label="Tốc độ luyện tiết tấu BPM" />
              </label>

              <label class="mini-check accent-check">
                <input type="checkbox" id="chk-rhythm-metro" ${this.metronomeOn ? 'checked' : ''} />
                <span>Metronome Nền</span>
              </label>
            </div>

            <div class="rhythm-tb-group">
              <div class="seg-group" role="group" aria-label="Chế độ luyện hoặc thi">
                <button type="button" class="seg-btn${this.mode === 'loop' ? ' active' : ''}" data-rhythm-mode="loop">Lặp Vòng</button>
                <button type="button" class="seg-btn${this.mode === 'exam' ? ' active' : ''}" data-rhythm-mode="exam">Thi 4 Ô Nhịp</button>
              </div>

              <div class="seg-group" role="group" aria-label="Âm thanh gõ nhịp">
                <button type="button" class="seg-btn${this.soundMode === 'rimshot' ? ' active' : ''}" data-rhythm-sound="rimshot">Gỗ / Rimshot</button>
                <button type="button" class="seg-btn${this.soundMode === 'piano' ? ' active' : ''}" data-rhythm-sound="piano">U4 Felt Piano</button>
              </div>
            </div>
          </div>

          <div class="rhythm-conveyor-wrap">
            <div class="rhythm-conveyor" id="rhythm-grid-stage">
              <div class="rhythm-grid-row" style="grid-template-columns: repeat(${cur.totalSteps}, minmax(0, 1fr));">
                ${stepsHtml}
              </div>
              <div id="rhythm-tap-marks" class="rhythm-tap-marks" aria-hidden="true"></div>
              <div id="rhythm-playhead" class="rhythm-playhead" aria-hidden="true"></div>
            </div>
            <div class="rhythm-legend">
              <span><i class="lg-dot perfect"></i>Chuẩn (&le;28ms)</span>
              <span><i class="lg-dot good"></i>Tốt (&le;60ms)</span>
              <span><i class="lg-dot warn"></i>Lệch (&le;100ms)</span>
              <span><i class="lg-dot miss"></i>Trượt / Dư</span>
              <span>★ Trọng âm · 𝄾 Dấu lặng</span>
            </div>
          </div>

          <div class="rhythm-live-bottom">
            <div class="rhythm-status-col">
              <div id="rhythm-feedback-banner" class="rhythm-feedback-banner is-info">
                <strong id="rhythm-fb-label">Sẵn sàng luyện tập</strong>
                <span id="rhythm-fb-delta" class="mono-val">Bấm Nghe Mẫu AI hoặc Bắt Đầu Luyện</span>
              </div>

              <div class="rhythm-stats-row">
                <div class="rstat-box"><span>ĐỘ CHÍNH XÁC</span><strong id="rhythm-stat-acc" class="mono-val">0%</strong></div>
                <div class="rstat-box"><span>SAI SỐ TB</span><strong id="rhythm-stat-avg" class="mono-val">±0ms</strong></div>
                <div class="rstat-box"><span>COMBO</span><strong id="rhythm-stat-combo" class="mono-val">0 (Max 0)</strong></div>
              </div>
            </div>

            <button type="button" id="btn-rhythm-pad" class="rhythm-pad-btn">
              <strong>PAD GÕ NHỊP</strong>
              <span class="mono-val">Phím Space · J / K · Đàn MIDI SE61</span>
            </button>
          </div>

          <div id="rhythm-summary-card" class="rhythm-summary-card hidden"></div>
        </section>
      </div>
    `;

    this._bindEvents();
  }

  _bindEvents() {
    if (!this.mount) return;

    this.mount.querySelectorAll('[data-rhythm-lesson]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectLesson(btn.dataset.rhythmLesson);
      });
    });

    this.mount.querySelector('#btn-rhythm-demo')?.addEventListener('click', () => {
      this.startDemo();
    });

    this.mount.querySelector('#btn-rhythm-start')?.addEventListener('click', () => {
      this.startPractice();
    });

    const bpmSlider = this.mount.querySelector('#rhythm-bpm-slider');
    if (bpmSlider) {
      bpmSlider.addEventListener('input', (e) => {
        this.bpm = Math.max(60, Math.min(140, Number(e.target.value) || 84));
        const valEl = this.mount.querySelector('#rhythm-bpm-val');
        if (valEl) valEl.textContent = String(this.bpm);
      });
    }

    const metroChk = this.mount.querySelector('#chk-rhythm-metro');
    if (metroChk) {
      metroChk.addEventListener('change', (e) => {
        this.metronomeOn = Boolean(e.target.checked);
      });
    }

    this.mount.querySelectorAll('[data-rhythm-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.rhythmMode === 'exam' ? 'exam' : 'loop';
        if (this.mode === next) return;
        this.stop();
        this.mode = next;
        this.mount.querySelectorAll('[data-rhythm-mode]').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
      });
    });

    this.mount.querySelectorAll('[data-rhythm-sound]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.dataset.rhythmSound === 'piano' ? 'piano' : 'rimshot';
        this.soundMode = next;
        if (next === 'piano') {
          this.audio.ensurePianoLoaded?.();
        }
        this.mount.querySelectorAll('[data-rhythm-sound]').forEach((b) =>
          b.classList.toggle('active', b === btn)
        );
      });
    });

    const padBtn = this.mount.querySelector('#btn-rhythm-pad');
    if (padBtn) {
      padBtn.addEventListener('pointerdown', (e) => {
        if (e.cancelable) e.preventDefault();
        this.handleTap('pad', 0.9);
      });
    }
  }
}
