import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { buildReview, REVIEW_WORD_SEGMENTS, REVIEW_PATTERN_SPEECH, reviewQuickLabel, reviewDetailLabel } from '../src/audio-review.js';

const content = JSON.parse(readFileSync(new URL('../data/content.json', import.meta.url)));
const l13 = content.additionalLessons.find((c) => c.lessonId === 'hsk2-l13');
const dom = new JSDOM(readFileSync(new URL('../index.html', import.meta.url), 'utf8'), { url: 'https://example.test/HSK3.0/' });
for (const k of ['window', 'document', 'location', 'localStorage', 'FormData']) globalThis[k] = dom.window[k];
Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator, configurable: true });
window.scrollTo = () => {}; window.scrollBy = () => {}; dom.window.Element.prototype.scrollIntoView = () => {};
globalThis.requestAnimationFrame = (fn) => { fn(); return 0; };
globalThis.speechSynthesis = { getVoices: () => [{ lang: 'zh-CN', name: 'Test' }], cancel() {}, speak() {}, addEventListener() {} };
class TestAudio extends EventTarget {
  constructor() { super(); this.paused = true; this.ended = false; this.duration = 10; this.currentTime = 0; this.readyState = 1; }
  async play() { this.paused = false; this.dispatchEvent(new Event('play')); }
  pause() { this.paused = true; this.dispatchEvent(new Event('pause')); }
}
globalThis.Audio = TestAudio;
globalThis.fetch = async () => ({ ok: true, json: async () => structuredClone(content) });
localStorage.setItem('hsk30.progress.v1', JSON.stringify({ schemaVersion: 1, learningRevision: 'textbook-pilot-v2', contentRevision: content.contentVersion }));
await import('../src/app.js');
const tick = () => new Promise((r) => setTimeout(r, 20));
await tick();
async function route(path) { location.hash = '#/' + path; await tick(); }
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];


test('hsk2 lesson 13 build: 24 sentences, 13 words in 4 groups, 8 textbook tracks + 1 workbook track', () => {
  assert.ok(l13, 'hsk2-l13 exists in additionalLessons');
  const stub = content.lessons.find((l) => l.id === 'hsk2-l13');
  assert.equal(stub.publicationStatus, 'pilot-ready');
  assert.equal(stub.titleZh, '我们爱上中文课');
  assert.equal(stub.textbookAudioTrackCount, 8);
  assert.equal(stub.workbookAudioTrackCount, 1);
  assert.deepEqual(stub.grammarIds, l13.knowledgePoints.map((k) => k.id));
  assert.equal(l13.reader.sentences.length, 24);
  assert.deepEqual(l13.reader.passages.map((g) => g.sentenceIds.length), [6, 7, 8, 3]);
  assert.deepEqual(l13.prepWords.map((w) => w.dialogueGroup), [1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 4, 4]);
  assert.deepEqual(l13.prepGroups.map((g) => g.trackId), ['trk-tb2-l13-2', 'trk-tb2-l13-4', 'trk-tb2-l13-6', 'trk-tb2-l13-8']);
  for (const w of l13.prepWords) assert.ok(w.audio && w.audio.status === 'asr-draft', w.id);
  const tracks = l13.reader.audioTracks.filter((t) => t.id.startsWith('trk-tb2-'));
  assert.equal(tracks.length, 8);
  for (const [i, t] of tracks.entries()) {
    assert.equal(t.url, `https://cdn.baulchino.com/new-hsk-books-audios/hsk-2-textbook/lesson-13/13-${i + 1}.mp3`, t.id);
  }
  const wbTrack = l13.reader.audioTracks.find((t) => t.id === 'trk-wb2-l13-1');
  assert.ok(wbTrack, 'workbook listening track registered');
  assert.equal(wbTrack.url, 'https://cdn.baulchino.com/new-hsk-books-audios/hsk-2-workbook/lesson-13/13-1.mp3');
  for (const s of l13.reader.sentences) {
    const t = tracks.find((x) => x.id === s.audio.trackId);
    assert.ok(t && s.audio.end <= t.durationSec && s.audio.start < s.audio.end, s.id);
    assert.equal(s.transcriptStatus, 'print-verified', s.id);
  }
  // summary audio is intentionally not part of this round (script approval pending)
  assert.equal(l13.summaryAudio, 'audio/summary/hsk2-l13.mp3');
});

test('hsk2 lesson 13 build: 3 grammar points + 1 tip + character foundation + D27 summary', () => {
  const grammar = l13.knowledgePoints.filter((k) => k.kind === 'grammar');
  assert.equal(grammar.length, 4); // 3 main grammar + 1 小语助力 tip
  const main = grammar.filter((k) => !(k.kindLabel || '').startsWith('Mẹo'));
  assert.equal(main.length, 3);
  for (const k of main) {
    assert.ok(k.useWhenVi && k.useWhenVi.length > 10, k.id);
    assert.ok(k.quickCheck && ['1', '2'].includes(k.quickCheck.answer), k.id);
  }
  const exZh = Object.fromEntries(main.map((k) => [k.id, k.examples.map((e) => e.zh)]));
  assert.deepEqual(exZh['kp-hsk2-l13-shuangbin2'], [
    '王老师喜欢花，就送给她花吧。',
    '她拿给我一杯水。',
    '他卖给我一本中文书。',
  ]);
  assert.deepEqual(exZh['kp-hsk2-l13-bi7'], [
    '今天的词比昨天多了十个。',
    '姐姐比我大三岁。',
    '坐飞机比坐火车快五个多小时。',
  ]);
  assert.deepEqual(exZh['kp-hsk2-l13-bi8'], [
    '比我们一起买的那个本子贵一点儿。',
    '姐姐比我高一点儿。',
    '那间教室比这间大一些。',
  ]);
  const f = l13.knowledgePoints.find((k) => k.kind === 'foundation-characters');
  assert.ok(f && f.title.includes('右耳旁') && f.title.includes('反文旁'), 'foundation KP covers both radicals');
  assert.equal(l13.learningPath.length, 6);
  assert.equal(l13.summaryPoints.length, 5);
  for (const sp of l13.summaryPoints) assert.ok(sp.exampleZh && sp.bodyVi && sp.examplePinyin, sp.titleVi);
});

test('hsk2 lesson 13: 14 set items, 10 printed dialogue checks (D28) and 5 self-check tasks', () => {
  assert.equal(l13.exerciseSet.items.length, 14);
  const answers = Object.fromEntries([...l13.exerciseSet.items, ...l13.reader.passages.flatMap((g) => g.checkItems || [])].map((i) => [i.id, i.answer]));
  assert.deepEqual(answers, {
    'tb2l13-warm-1': '1', 'tb2l13-warm-2': '2', 'tb2l13-warm-3': '3', 'tb2l13-warm-4': '4', 'tb2l13-warm-5': '5', 'tb2l13-warm-6': '6',
    'tb2l13-fill-1': '3', 'tb2l13-fill-2': '1', 'tb2l13-fill-3': '5', 'tb2l13-fill-4': '2', 'tb2l13-fill-5': '4',
    'wb2l13-ext-1': '2', 'wb2l13-ext-2': '1', 'wb2l13-ext-3': '3',
    'tb2l13-text1-1': '1', 'tb2l13-text1-2': '2', 'tb2l13-text2-1': '3', 'tb2l13-text2-2': '3',
    'tb2l13-text3-1': '3', 'tb2l13-text3-2': '3', 'tb2l13-text4-1': '1', 'tb2l13-text4-2': '2', 'tb2l13-text4-3': '3', 'tb2l13-text4-4': '3',
  });
  const checks = l13.reader.passages.flatMap((g) => g.checkItems || []);
  assert.equal(checks.length, 10);
  for (const i of checks) {
    const t = l13.reader.audioTracks.find((x) => x.id === i.audioSegment.trackId);
    assert.ok(t && i.audioSegment.end <= t.durationSec, i.id);
  }
  for (const i of [...l13.exerciseSet.items, ...checks]) assert.ok(i.answerEvidence && i.answerEvidence.length > 20, i.id);
  const q = Object.fromEntries(checks.map((i) => [i.id, i.promptZh]));
  assert.equal(q['tb2l13-text1-1'], '同学们想送给王老师什么？');
  assert.equal(q['tb2l13-text2-2'], '同学们写错了哪个字？');
  assert.equal(q['tb2l13-text4-2'], '白家月送了王老师漂亮的花。');
  assert.equal(q['tb2l13-text4-4'], '同学们为什么送王老师花？');
  const stems = Object.fromEntries(l13.exerciseSet.items.map((i) => [i.id, i.promptZh]));
  assert.equal(stems['tb2l13-fill-1'], '你们（）有多少学生？');
  assert.equal(stems['tb2l13-fill-5'], '姐姐，家月（）我你已经接到她们了。谢谢你！');
  assert.equal(stems['wb2l13-ext-1'], '这些（）真漂亮，你想不想买一些？');
  assert.equal(stems['wb2l13-ext-3'], '旁边那个（）里可能有洗手间，你去那里找找吧。');
  for (const i of l13.exerciseSet.items.slice(0, 6)) for (const o of i.options) assert.ok(o.image && o.image.startsWith('assets/hsk2-lesson-13/'), i.id);
  assert.equal(l13.apply.tasks.length, 2);
  assert.equal(l13.selfCheckTasks.length, 5);
});

test('hsk2 lesson 13 writing set: 3 chars from writing-book page 13, stroke counts match data files', () => {
  const ws = content.writingSets.find((w) => w.id === 'writing-hsk2-l13');
  assert.ok(ws, 'writing set exists');
  assert.equal(ws.lessonId, 'hsk2-l13');
  assert.deepEqual(ws.chars.map((ch) => ch.char), ['都', '那', '教']);
  assert.deepEqual(ws.chars.map((ch) => ch.strokeCount), [10, 6, 11]);
  for (const ch of ws.chars) {
    const data = JSON.parse(readFileSync(new URL(`../data/hanzi/${ch.char}.json`, import.meta.url)));
    assert.equal(data.strokes.length, ch.strokeCount, ch.char);
  }
  const byChar = Object.fromEntries(ws.chars.map((ch) => [ch.char, ch]));
  assert.equal(byChar['都'].word.zh, '都来了');
  assert.equal(byChar['都'].sentence.zh, '我们班同学都来了。');
  assert.equal(byChar['那'].word.zh, '那件');
  assert.equal(byChar['那'].sentence.zh, '这件衣服比那件好看一些。');
  assert.equal(byChar['教'].word.zh, '教中文');
  assert.equal(byChar['教'].sentence.zh, '王老师教我们中文。');
  assert.equal(byChar['教'].word2.zh, '教室');
  assert.equal(byChar['教'].sentence2.zh, '这间教室比那间大一点儿。');
});

test('hsk2 lesson 13 audio review: default quick + full detail, two-reading word segments', () => {
  assert.equal(reviewQuickLabel(l13), 'Ý chính ngữ pháp + 1 câu mẫu');
  assert.equal(reviewDetailLabel(l13), '13 từ + 4 điểm ngữ pháp + 4 đoạn');
  const quick = buildReview(l13, 'quick');
  const detail = buildReview(l13, 'detail');
  assert.equal(quick.length, 39);
  assert.equal(detail.length, 199);
  for (const k of l13.knowledgePoints.filter((k) => k.kind === 'grammar')) {
    assert.ok(REVIEW_PATTERN_SPEECH[k.id], `paraphrase for ${k.id}`);
    assert.ok(detail.some((r) => r.source === k.id && r.label === 'Mẫu câu'), `detail pattern row for ${k.id}`);
  }
  const byTrack = new Map();
  for (const w of l13.prepWords) {
    const seg = REVIEW_WORD_SEGMENTS[w.id];
    assert.ok(seg && seg.end > w.audio.end, w.id);
    const carrier = detail.find((r) => r.source === w.id && r.audio);
    assert.ok(carrier && carrier.audio.start === seg.start && carrier.audio.end === seg.end, w.id);
    if (!byTrack.has(w.audio.trackId)) byTrack.set(w.audio.trackId, []);
    byTrack.get(w.audio.trackId).push(seg);
  }
  for (const segs of byTrack.values()) {
    segs.sort((a, b) => a.start - b.start);
    for (let i = 1; i < segs.length; i++) assert.ok(segs[i - 1].end < segs[i].start, `${segs[i - 1].end} < ${segs[i].start}`);
  }
  for (const r of [...quick, ...detail]) {
    assert.ok(r.speechText && r.speechText.length > 0, `${r.label} speechText`);
    if (r.lang === 'vi-VN' && r.label !== 'Mẫu câu') {
      assert.ok(!/\p{Script=Han}/u.test(r.speechText), `No Hanzi in vi-VN row: ${r.label} -> ${r.speechText}`);
    }
  }
});

test('hsk2 lesson 13 UI: intro, summary (no summary audio), writing view', async () => {
  await route('lesson/hsk2-l13');
  const entry = $('.writing-entry');
  assert.ok(entry, 'writing entry card on lesson intro');
  assert.ok(entry.textContent.includes('都'));
  assert.ok(entry.querySelector('a[href="#/writing/hsk2-l13"]'));
  await route('lesson/hsk2-l13/summary');
  assert.equal($('[data-summary-audio]')?.getAttribute('src'), 'audio/summary/hsk2-l13.mp3', 'summary audio card rendered');
  assert.ok(document.body.textContent.includes('Tổng kết bài'));
  assert.ok(document.body.textContent.includes('Câu hai tân ngữ'));
  await route('writing/hsk2-l13');
  assert.equal($$('.char-card').length, 3);
  await route('writing/hsk2-l13/w-h2l13-dou');
  assert.ok(document.body.textContent.includes('BƯỚC 1'));
  assert.ok(document.body.textContent.includes('BƯỚC 6'));
  assert.ok($('.static-char').textContent.includes('都'));
});
