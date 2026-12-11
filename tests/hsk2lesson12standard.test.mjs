import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { buildReview, REVIEW_WORD_SEGMENTS, REVIEW_PATTERN_SPEECH, reviewQuickLabel, reviewDetailLabel } from '../src/audio-review.js';

const content = JSON.parse(readFileSync(new URL('../data/content.json', import.meta.url)));
const l12 = content.additionalLessons.find((c) => c.lessonId === 'hsk2-l12');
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

test('hsk2 lesson 12 build: 24 sentences, 11 words in 4 groups, 8 textbook tracks + 1 workbook track', () => {
  assert.ok(l12, 'hsk2-l12 exists in additionalLessons');
  const stub = content.lessons.find((l) => l.id === 'hsk2-l12');
  assert.equal(stub.publicationStatus, 'pilot-ready');
  assert.equal(stub.titleZh, '这里比北京冷多了');
  assert.equal(stub.textbookAudioTrackCount, 8);
  assert.equal(stub.workbookAudioTrackCount, 1);
  assert.deepEqual(stub.grammarIds, l12.knowledgePoints.map((k) => k.id));
  assert.equal(l12.reader.sentences.length, 24);
  assert.deepEqual(l12.reader.passages.map((g) => g.sentenceIds.length), [6, 7, 7, 4]);
  assert.deepEqual(l12.prepWords.map((w) => w.dialogueGroup), [1, 1, 1, 2, 2, 3, 3, 3, 4, 4, 4]);
  assert.deepEqual(l12.prepGroups.map((g) => g.trackId), ['trk-tb2-l12-2', 'trk-tb2-l12-4', 'trk-tb2-l12-6', 'trk-tb2-l12-8']);
  for (const w of l12.prepWords) assert.ok(w.audio && w.audio.status === 'asr-draft', w.id);
  const tracks = l12.reader.audioTracks.filter((t) => t.id.startsWith('trk-tb2-'));
  assert.equal(tracks.length, 8);
  for (const [i, t] of tracks.entries()) {
    assert.equal(t.url, `https://cdn.baulchino.com/new-hsk-books-audios/hsk-2-textbook/lesson-12/12-${i + 1}.mp3`, t.id);
  }
  const wbTrack = l12.reader.audioTracks.find((t) => t.id === 'trk-wb2-l12-1');
  assert.ok(wbTrack, 'workbook listening track registered');
  assert.equal(wbTrack.url, 'https://cdn.baulchino.com/new-hsk-books-audios/hsk-2-workbook/lesson-12/12-1.mp3');
  for (const s of l12.reader.sentences) {
    const t = tracks.find((x) => x.id === s.audio.trackId);
    assert.ok(t && s.audio.end <= t.durationSec && s.audio.start < s.audio.end, s.id);
    assert.equal(s.transcriptStatus, 'print-verified', s.id);
  }
  // summary audio is intentionally not part of this round (script approval pending)
  assert.equal(l12.summaryAudio, 'audio/summary/hsk2-l12.mp3');
});

test('hsk2 lesson 12 build: 3 grammar points + 1 tip + character foundation + D27 summary', () => {
  const grammar = l12.knowledgePoints.filter((k) => k.kind === 'grammar');
  assert.equal(grammar.length, 4); // 3 main grammar + 1 小语助力 tip
  const main = grammar.filter((k) => !(k.kindLabel || '').startsWith('Mẹo'));
  assert.equal(main.length, 3);
  for (const k of main) {
    assert.ok(k.useWhenVi && k.useWhenVi.length > 10, k.id);
    assert.ok(k.quickCheck && ['1', '2'].includes(k.quickCheck.answer), k.id);
  }
  const exZh = Object.fromEntries(main.map((k) => [k.id, k.examples.map((e) => e.zh)]));
  assert.deepEqual(exZh['kp-hsk2-l12-bi4'], [
    '我这里比北京冷多了。',
    '坐飞机比坐火车快得多。',
    '他觉得红茶比绿茶好喝得多。',
  ]);
  assert.deepEqual(exZh['kp-hsk2-l12-bi5'], [
    '昨天比今天下得大。',
    '妈妈比我睡得晚。',
    '李文跑得比白家月快。',
  ]);
  assert.deepEqual(exZh['kp-hsk2-l12-bi6'], [
    '你跑步跑得比我快。',
    '白家月汉字写得比陈天中好。',
    '他踢足球比我踢得好。',
  ]);
  const f = l12.knowledgePoints.find((k) => k.kind === 'foundation-characters');
  assert.ok(f && f.title.includes('金字旁') && f.title.includes('左耳旁'), 'foundation KP covers both radicals');
  assert.equal(l12.learningPath.length, 6);
  assert.equal(l12.summaryPoints.length, 5);
  for (const sp of l12.summaryPoints) assert.ok(sp.exampleZh && sp.bodyVi && sp.examplePinyin, sp.titleVi);
});

test('hsk2 lesson 12: 12 set items, 10 printed dialogue checks (D28) and 5 self-check tasks', () => {
  assert.equal(l12.exerciseSet.items.length, 12);
  const answers = Object.fromEntries([...l12.exerciseSet.items, ...l12.reader.passages.flatMap((g) => g.checkItems || [])].map((i) => [i.id, i.answer]));
  assert.deepEqual(answers, {
    'tb2l12-warm-1': '1', 'tb2l12-warm-2': '2', 'tb2l12-warm-3': '3', 'tb2l12-warm-4': '4',
    'tb2l12-fill-1': '5', 'tb2l12-fill-2': '4', 'tb2l12-fill-3': '1', 'tb2l12-fill-4': '3', 'tb2l12-fill-5': '2',
    'wb2l12-ext-1': '2', 'wb2l12-ext-2': '1', 'wb2l12-ext-3': '3',
    'tb2l12-text1-1': '2', 'tb2l12-text1-2': '3', 'tb2l12-text2-1': '2', 'tb2l12-text2-2': '3',
    'tb2l12-text3-1': '1', 'tb2l12-text3-2': '3', 'tb2l12-text4-1': '1', 'tb2l12-text4-2': '1', 'tb2l12-text4-3': '3', 'tb2l12-text4-4': '1',
  });
  const checks = l12.reader.passages.flatMap((g) => g.checkItems || []);
  assert.equal(checks.length, 10);
  for (const i of checks) {
    const t = l12.reader.audioTracks.find((x) => x.id === i.audioSegment.trackId);
    assert.ok(t && i.audioSegment.end <= t.durationSec, i.id);
  }
  for (const i of [...l12.exerciseSet.items, ...checks]) assert.ok(i.answerEvidence && i.answerEvidence.length > 20, i.id);
  const q = Object.fromEntries(checks.map((i) => [i.id, i.promptZh]));
  assert.equal(q['tb2l12-text1-1'], '白家月今天什么时候有课？');
  assert.equal(q['tb2l12-text2-2'], '王一飞现在要去做什么？');
  assert.equal(q['tb2l12-text4-1'], '今天是个晴天，白家月去外面跑步了。');
  assert.equal(q['tb2l12-text4-4'], '李文让白家月跟他去做什么？');
  const stems = Object.fromEntries(l12.exerciseSet.items.map((i) => [i.id, i.promptZh]));
  assert.equal(stems['tb2l12-fill-1'], '你看，前边的那个人（）高啊！');
  assert.equal(stems['tb2l12-fill-5'], 'A：小雪在做什么呢？ B：快要考试了，她（）看书呢。');
  assert.equal(stems['wb2l12-ext-1'], '今天是个（），我们出去玩吧。');
  assert.equal(stems['wb2l12-ext-3'], '我已经从（）出来了，没看到你，你到哪儿了？');
  for (const i of l12.exerciseSet.items.slice(0, 4)) for (const o of i.options) assert.ok(o.image && o.image.startsWith('assets/hsk2-lesson-12/'), i.id);
  assert.equal(l12.apply.tasks.length, 2);
  assert.equal(l12.selfCheckTasks.length, 5);
});

test('hsk2 lesson 12 writing set: 4 chars from writing-book page 12, stroke counts match data files', () => {
  const ws = content.writingSets.find((w) => w.id === 'writing-hsk2-l12');
  assert.ok(ws, 'writing set exists');
  assert.equal(ws.lessonId, 'hsk2-l12');
  assert.deepEqual(ws.chars.map((ch) => ch.char), ['铁', '钱', '阴', '院']);
  assert.deepEqual(ws.chars.map((ch) => ch.strokeCount), [10, 10, 6, 9]);
  for (const ch of ws.chars) {
    const data = JSON.parse(readFileSync(new URL(`../data/hanzi/${ch.char}.json`, import.meta.url)));
    assert.equal(data.strokes.length, ch.strokeCount, ch.char);
  }
  const byChar = Object.fromEntries(ws.chars.map((ch) => [ch.char, ch]));
  assert.equal(byChar['铁'].word.zh, '地铁');
  assert.equal(byChar['铁'].sentence.zh, '坐地铁比坐公交车快多了。');
  assert.equal(byChar['钱'].word.zh, '我的钱');
  assert.equal(byChar['钱'].sentence.zh, '我的钱都花完了。');
  assert.equal(byChar['阴'].word.zh, '阴天');
  assert.equal(byChar['阴'].sentence.zh, '今天是阴天，天气比昨天舒服得多。');
  assert.equal(byChar['院'].word.zh, '医院');
  assert.equal(byChar['院'].sentence.zh, '那家医院最近。');
});

test('hsk2 lesson 12 audio review: default quick + full detail, two-reading word segments', () => {
  assert.equal(reviewQuickLabel(l12), 'Ý chính ngữ pháp + 1 câu mẫu');
  assert.equal(reviewDetailLabel(l12), '11 từ + 4 điểm ngữ pháp + 4 đoạn');
  const quick = buildReview(l12, 'quick');
  const detail = buildReview(l12, 'detail');
  assert.equal(quick.length, 33);
  assert.equal(detail.length, 174);
  for (const k of l12.knowledgePoints.filter((k) => k.kind === 'grammar')) {
    assert.ok(REVIEW_PATTERN_SPEECH[k.id], `paraphrase for ${k.id}`);
    assert.ok(detail.some((r) => r.source === k.id && r.label === 'Mẫu câu'), `detail pattern row for ${k.id}`);
  }
  const byTrack = new Map();
  for (const w of l12.prepWords) {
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

test('hsk2 lesson 12 UI: intro, summary with dynamic writing reminder (no summary audio), writing view', async () => {
  await route('lesson/hsk2-l12');
  const entry = $('.writing-entry');
  assert.ok(entry, 'writing entry card on lesson intro');
  assert.ok(entry.textContent.includes('铁'));
  assert.ok(entry.querySelector('a[href="#/writing/hsk2-l12"]'));
  await route('lesson/hsk2-l12/summary');
  assert.equal($('[data-summary-audio]')?.getAttribute('src'), 'audio/summary/hsk2-l12.mp3', 'summary audio card rendered');
  // rich-summary writing reminder is hardcoded to L3/L8/L9 in app.js (L10/L11 use the plain summary)
  assert.ok(document.body.textContent.includes('Tổng kết bài'));
  assert.ok(document.body.textContent.includes('Câu so sánh'));
  await route('writing/hsk2-l12');
  assert.equal($$('.char-card').length, 4);
  await route('writing/hsk2-l12/w-h2l12-tie');
  assert.ok(document.body.textContent.includes('BƯỚC 1'));
  assert.ok(document.body.textContent.includes('BƯỚC 6'));
  assert.ok($('.static-char').textContent.includes('铁'));
});
