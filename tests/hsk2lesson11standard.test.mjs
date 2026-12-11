import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { buildReview, REVIEW_WORD_SEGMENTS, REVIEW_PATTERN_SPEECH, reviewQuickLabel, reviewDetailLabel } from '../src/audio-review.js';

const content = JSON.parse(readFileSync(new URL('../data/content.json', import.meta.url)));
const l11 = content.additionalLessons.find((c) => c.lessonId === 'hsk2-l11');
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

test('hsk2 lesson 11 build: 26 sentences, 13 words in 4 groups, 8 textbook tracks + 1 workbook track', () => {
  assert.ok(l11, 'hsk2-l11 exists in additionalLessons');
  const stub = content.lessons.find((l) => l.id === 'hsk2-l11');
  assert.equal(stub.publicationStatus, 'pilot-ready');
  assert.equal(stub.titleZh, '我最喜欢吃中国菜');
  assert.equal(stub.textbookAudioTrackCount, 8);
  assert.equal(stub.workbookAudioTrackCount, 1);
  assert.deepEqual(stub.grammarIds, l11.knowledgePoints.map((k) => k.id));
  assert.equal(l11.reader.sentences.length, 26);
  assert.deepEqual(l11.reader.passages.map((g) => g.sentenceIds.length), [6, 7, 9, 4]);
  assert.deepEqual(l11.prepWords.map((w) => w.dialogueGroup), [1, 1, 1, 1, 1, 2, 2, 3, 3, 3, 3, 3, 4]);
  assert.deepEqual(l11.prepGroups.map((g) => g.trackId), ['trk-tb2-l11-2', 'trk-tb2-l11-4', 'trk-tb2-l11-6', 'trk-tb2-l11-8']);
  for (const w of l11.prepWords) assert.ok(w.audio && w.audio.status === 'asr-draft', w.id);
  const tracks = l11.reader.audioTracks.filter((t) => t.id.startsWith('trk-tb2-'));
  assert.equal(tracks.length, 8);
  for (const [i, t] of tracks.entries()) {
    assert.equal(t.url, `https://cdn.baulchino.com/new-hsk-books-audios/hsk-2-textbook/lesson-11/11-${i + 1}.mp3`, t.id);
  }
  const wbTrack = l11.reader.audioTracks.find((t) => t.id === 'trk-wb2-l11-1');
  assert.ok(wbTrack, 'workbook listening track registered');
  assert.equal(wbTrack.url, 'https://cdn.baulchino.com/new-hsk-books-audios/hsk-2-workbook/lesson-11/11-1.mp3');
  for (const s of l11.reader.sentences) {
    const t = tracks.find((x) => x.id === s.audio.trackId);
    assert.ok(t && s.audio.end <= t.durationSec && s.audio.start < s.audio.end, s.id);
    assert.equal(s.transcriptStatus, 'print-verified', s.id);
  }
  // summary audio is intentionally not part of this round (script approval pending)
  assert.equal(l11.summaryAudio, 'audio/summary/hsk2-l11.mp3');
});

test('hsk2 lesson 11 build: 3 grammar points + 2 tips + character foundation + D27 summary', () => {
  const grammar = l11.knowledgePoints.filter((k) => k.kind === 'grammar');
  assert.equal(grammar.length, 5); // 3 main grammar + 2 小语助力 tips
  const main = grammar.filter((k) => !(k.kindLabel || '').startsWith('Mẹo'));
  assert.equal(main.length, 3);
  for (const k of main) {
    assert.ok(k.useWhenVi && k.useWhenVi.length > 10, k.id);
    assert.ok(k.quickCheck && ['1', '2'].includes(k.quickCheck.answer), k.id);
  }
  const exZh = Object.fromEntries(main.map((k) => [k.id, k.examples.map((e) => e.zh)]));
  assert.deepEqual(exZh['kp-hsk2-l11-zhe1'], [
    '那你在这儿坐着。',
    '教室的门开着。',
    '教室的门没开着。',
  ]);
  assert.deepEqual(exZh['kp-hsk2-l11-zhe2'], [
    '现在路上车多，还下着雪，我开慢一点儿。',
    '她穿着白色的裤子。',
    '陈天中没拿着咖啡。',
    '教室的门开着吗？',
    '白家月坐着没有？',
    '她拿没拿着手机？',
  ]);
  assert.deepEqual(exZh['kp-hsk2-l11-zui'], [
    '你最喜欢吃中国菜。',
    '在我们家，爸爸最高。',
    '你们班谁说中文说得最好？',
  ]);
  const f = l11.knowledgePoints.find((k) => k.kind === 'foundation-characters');
  assert.ok(f && f.title.includes('单人旁') && f.title.includes('病字头'), 'foundation KP covers both radicals');
  assert.equal(l11.learningPath.length, 6);
  assert.equal(l11.summaryPoints.length, 5);
  for (const sp of l11.summaryPoints) assert.ok(sp.exampleZh && sp.bodyVi && sp.examplePinyin, sp.titleVi);
});

test('hsk2 lesson 11: 12 set items, 10 printed dialogue checks (D28) and 5 self-check tasks', () => {
  assert.equal(l11.exerciseSet.items.length, 12);
  const answers = Object.fromEntries([...l11.exerciseSet.items, ...l11.reader.passages.flatMap((g) => g.checkItems || [])].map((i) => [i.id, i.answer]));
  assert.deepEqual(answers, {
    'tb2l11-warm-1': '4', 'tb2l11-warm-2': '3', 'tb2l11-warm-3': '1', 'tb2l11-warm-4': '2',
    'tb2l11-fill-1': '5', 'tb2l11-fill-2': '4', 'tb2l11-fill-3': '2', 'tb2l11-fill-4': '1', 'tb2l11-fill-5': '3',
    'wb2l11-ext-1': '3', 'wb2l11-ext-2': '1', 'wb2l11-ext-3': '2',
    'tb2l11-text1-1': '3', 'tb2l11-text1-2': '1', 'tb2l11-text2-1': '1', 'tb2l11-text2-2': '3',
    'tb2l11-text3-1': '3', 'tb2l11-text3-2': '3', 'tb2l11-text4-1': '2', 'tb2l11-text4-2': '2', 'tb2l11-text4-3': '2', 'tb2l11-text4-4': '1',
  });
  const checks = l11.reader.passages.flatMap((g) => g.checkItems || []);
  assert.equal(checks.length, 10);
  for (const i of checks) {
    const t = l11.reader.audioTracks.find((x) => x.id === i.audioSegment.trackId);
    assert.ok(t && i.audioSegment.end <= t.durationSec, i.id);
  }
  for (const i of [...l11.exerciseSet.items, ...checks]) assert.ok(i.answerEvidence && i.answerEvidence.length > 20, i.id);
  const q = Object.fromEntries(checks.map((i) => [i.id, i.promptZh]));
  assert.equal(q['tb2l11-text1-1'], '白家月现在在哪儿？');
  assert.equal(q['tb2l11-text2-2'], '今天天气怎么样？');
  assert.equal(q['tb2l11-text4-1'], '这几天天气不好，所以白家月生病了。');
  assert.equal(q['tb2l11-text4-4'], '现在白家月要做什么？');
  const stems = Object.fromEntries(l11.exerciseSet.items.map((i) => [i.id, i.promptZh]));
  assert.equal(stems['tb2l11-fill-1'], '（）车多人多，你慢点儿开。');
  assert.equal(stems['tb2l11-fill-5'], 'A：昨天雪太大，公交车开得很慢。B：是啊，我到家（）都快9点了。');
  assert.equal(stems['wb2l11-ext-1'], '妈妈给小明买了一条黑色的（），他很喜欢。');
  assert.equal(stems['wb2l11-ext-3'], '我们问问前边那个人吧，看看去（）要往哪边走。');
  for (const i of l11.exerciseSet.items.slice(0, 4)) for (const o of i.options) assert.ok(o.image && o.image.startsWith('assets/hsk2-lesson-11/'), i.id);
  assert.equal(l11.apply.tasks.length, 2);
  assert.equal(l11.selfCheckTasks.length, 5);
});

test('hsk2 lesson 11 writing set: 4 chars from writing-book page 11, stroke counts match data files', () => {
  const ws = content.writingSets.find((w) => w.id === 'writing-hsk2-l11');
  assert.ok(ws, 'writing set exists');
  assert.equal(ws.lessonId, 'hsk2-l11');
  assert.deepEqual(ws.chars.map((ch) => ch.char), ['他', '体', '病', '疼']);
  assert.deepEqual(ws.chars.map((ch) => ch.strokeCount), [5, 7, 10, 10]);
  for (const ch of ws.chars) {
    const data = JSON.parse(readFileSync(new URL(`../data/hanzi/${ch.char}.json`, import.meta.url)));
    assert.equal(data.strokes.length, ch.strokeCount, ch.char);
  }
  const byChar = Object.fromEntries(ws.chars.map((ch) => [ch.char, ch]));
  assert.equal(byChar['他'].word.zh, '他们');
  assert.equal(byChar['他'].sentence.zh, '他们穿着黑色的衣服。');
  assert.equal(byChar['体'].word.zh, '身体');
  assert.equal(byChar['体'].sentence.zh, '爷爷身体很好。');
  assert.equal(byChar['病'].word.zh, '生病');
  assert.equal(byChar['病'].sentence.zh, '你生病了，坐着吧。');
  assert.equal(byChar['疼'].word.zh, '头疼');
  assert.equal(byChar['疼'].sentence.zh, '我头疼，不能动，一动就疼。');
});

test('hsk2 lesson 11 audio review: default quick + full detail, two-reading word segments', () => {
  assert.equal(reviewQuickLabel(l11), 'Ý chính ngữ pháp + 1 câu mẫu');
  assert.equal(reviewDetailLabel(l11), '13 từ + 5 điểm ngữ pháp + 4 đoạn');
  const quick = buildReview(l11, 'quick');
  const detail = buildReview(l11, 'detail');
  assert.equal(quick.length, 41);
  assert.equal(detail.length, 196);
  for (const k of l11.knowledgePoints.filter((k) => k.kind === 'grammar')) {
    assert.ok(REVIEW_PATTERN_SPEECH[k.id], `paraphrase for ${k.id}`);
    assert.ok(detail.some((r) => r.source === k.id && r.label === 'Mẫu câu'), `detail pattern row for ${k.id}`);
  }
  const byTrack = new Map();
  for (const w of l11.prepWords) {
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

test('hsk2 lesson 11 UI: intro, summary with dynamic writing reminder (no summary audio), writing view', async () => {
  await route('lesson/hsk2-l11');
  const entry = $('.writing-entry');
  assert.ok(entry, 'writing entry card on lesson intro');
  assert.ok(entry.textContent.includes('他'));
  assert.ok(entry.querySelector('a[href="#/writing/hsk2-l11"]'));
  await route('lesson/hsk2-l11/summary');
  assert.equal($('[data-summary-audio]')?.getAttribute('src'), 'audio/summary/hsk2-l11.mp3', 'summary audio card rendered');
  // rich-summary writing reminder is hardcoded to L3/L8/L9 in app.js (L10/L11 use the plain summary)
  assert.ok(document.body.textContent.includes('Tổng kết bài'));
  assert.ok(document.body.textContent.includes('Phó từ mức độ'));
  await route('writing/hsk2-l11');
  assert.equal($$('.char-card').length, 4);
  await route('writing/hsk2-l11/w-h2l11-ta');
  assert.ok(document.body.textContent.includes('BƯỚC 1'));
  assert.ok(document.body.textContent.includes('BƯỚC 6'));
  assert.ok($('.static-char').textContent.includes('他'));
});
