import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { buildReview, REVIEW_WORD_SEGMENTS, REVIEW_PATTERN_SPEECH, reviewQuickLabel, reviewDetailLabel } from '../src/audio-review.js';

const content = JSON.parse(readFileSync(new URL('../data/content.json', import.meta.url)));
const l15 = content.additionalLessons.find((c) => c.lessonId === 'hsk2-l15');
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


test('hsk2 lesson 15 build: 26 sentences, 12 words in 4 groups, 8 textbook tracks + 1 workbook track', () => {
  assert.ok(l15, 'hsk2-l15 exists in additionalLessons');
  const stub = content.lessons.find((l) => l.id === 'hsk2-l15');
  assert.equal(stub.publicationStatus, 'pilot-ready');
  assert.equal(stub.titleZh, '我想再去一次中国');
  assert.equal(stub.textbookAudioTrackCount, 8);
  assert.equal(stub.workbookAudioTrackCount, 1);
  assert.deepEqual(stub.grammarIds, l15.knowledgePoints.map((k) => k.id));
  assert.equal(l15.reader.sentences.length, 26);
  assert.deepEqual(l15.reader.passages.map((g) => g.sentenceIds.length), [6, 9, 7, 4]);
  assert.deepEqual(l15.prepWords.map((w) => w.dialogueGroup), [1, 2, 2, 2, 2, 2, 2, 3, 3, 3, 4, 4]);
  assert.deepEqual(l15.prepGroups.map((g) => g.trackId), ['trk-tb2-l15-2', 'trk-tb2-l15-4', 'trk-tb2-l15-6', 'trk-tb2-l15-8']);
  for (const w of l15.prepWords) assert.ok(w.audio && w.audio.status === 'asr-draft', w.id);
  const tracks = l15.reader.audioTracks.filter((t) => t.id.startsWith('trk-tb2-'));
  assert.equal(tracks.length, 8);
  for (const [i, t] of tracks.entries()) {
    assert.equal(t.url, `https://cdn.baulchino.com/new-hsk-books-audios/hsk-2-textbook/lesson-15/15-${i + 1}.mp3`, t.id);
  }
  const wbTrack = l15.reader.audioTracks.find((t) => t.id === 'trk-wb2-l15-1');
  assert.ok(wbTrack, 'workbook listening track registered');
  assert.equal(wbTrack.url, 'https://cdn.baulchino.com/new-hsk-books-audios/hsk-2-workbook/lesson-15/15-1.mp3');
  for (const s of l15.reader.sentences) {
    const t = tracks.find((x) => x.id === s.audio.trackId);
    assert.ok(t && s.audio.end <= t.durationSec && s.audio.start < s.audio.end, s.id);
    assert.equal(s.transcriptStatus, 'print-verified', s.id);
  }
  // summary audio is intentionally not part of this round (script approval pending)
  assert.equal(l15.summaryAudio, 'audio/summary/hsk2-l15.mp3');
});

test('hsk2 lesson 15 build: 3 grammar points + character foundation + D27 summary', () => {
  const grammar = l15.knowledgePoints.filter((k) => k.kind === 'grammar');
  assert.equal(grammar.length, 3); // 3 main grammar, no tip
  const main = grammar.filter((k) => !(k.kindLabel || '').startsWith('Mẹo'));
  assert.equal(main.length, 3);
  for (const k of main) {
    assert.ok(k.useWhenVi && k.useWhenVi.length > 10, k.id);
    assert.ok(k.quickCheck && ['1', '2'].includes(k.quickCheck.answer), k.id);
  }
  const exZh = Object.fromEntries(main.map((k) => [k.id, k.examples.map((e) => e.zh)]));
  assert.deepEqual(exZh['kp-hsk2-l15-dongliang1'], [
    '我想去中国，虽然去过一次，但是很想再去一次。',
    '安妮去过一次北京。',
    '李文见了杨同乐两次。',
  ]);
  assert.deepEqual(exZh['kp-hsk2-l15-dongliang2'], [
    '因为我想再吃一次烤鸭，再喝一次奶茶。',
    '我想找他一次。',
    '安妮来过这儿两次。',
  ]);
  assert.deepEqual(exZh['kp-hsk2-l15-you2'], [
    '你有一年没回国了吧？',
    '你女儿今年有10岁了吗？',
    '我有一个月没给家里打电话了。',
  ]);
  const f = l15.knowledgePoints.find((k) => k.kind === 'foundation-characters');
  assert.ok(f && f.title.includes('女字旁') && f.title.includes('月字旁'), 'foundation KP covers both radicals');
  assert.equal(l15.learningPath.length, 6);
  assert.equal(l15.summaryPoints.length, 4);
  for (const sp of l15.summaryPoints) assert.ok(sp.exampleZh && sp.bodyVi && sp.examplePinyin, sp.titleVi);
});

test('hsk2 lesson 15: 12 set items, 10 printed dialogue checks (D28) and 5 self-check tasks', () => {
  assert.equal(l15.exerciseSet.items.length, 12);
  const answers = Object.fromEntries([...l15.exerciseSet.items, ...l15.reader.passages.flatMap((g) => g.checkItems || [])].map((i) => [i.id, i.answer]));
  assert.deepEqual(answers, {
    'tb2l15-warm-1': '1', 'tb2l15-warm-2': '2', 'tb2l15-warm-3': '3', 'tb2l15-warm-4': '4',
    'tb2l15-fill-1': '4', 'tb2l15-fill-2': '3', 'tb2l15-fill-3': '1', 'tb2l15-fill-4': '5', 'tb2l15-fill-5': '2',
    'wb2l15-ext-1': '1', 'wb2l15-ext-2': '2', 'wb2l15-ext-3': '3',
    'tb2l15-text1-1': '2', 'tb2l15-text1-2': '1', 'tb2l15-text2-1': '1', 'tb2l15-text2-2': '3',
    'tb2l15-text3-1': '3', 'tb2l15-text3-2': '3', 'tb2l15-text4-1': '2', 'tb2l15-text4-2': '2', 'tb2l15-text4-3': '1', 'tb2l15-text4-4': '2',
  });
  const checks = l15.reader.passages.flatMap((g) => g.checkItems || []);
  assert.equal(checks.length, 10);
  for (const i of checks) {
    const t = l15.reader.audioTracks.find((x) => x.id === i.audioSegment.trackId);
    assert.ok(t && i.audioSegment.end <= t.durationSec, i.id);
  }
  for (const i of [...l15.exerciseSet.items, ...checks]) assert.ok(i.answerEvidence && i.answerEvidence.length > 20, i.id);
  const q = Object.fromEntries(checks.map((i) => [i.id, i.promptZh]));
  assert.equal(q['tb2l15-text1-1'], '同学们要开始做什么？');
  assert.equal(q['tb2l15-text2-1'], '白家月要去哪儿？');
  assert.equal(q['tb2l15-text4-1'], '李文经常回北京，所以不想家。');
  assert.equal(q['tb2l15-text4-4'], '白家月要做什么？');
  const stems = Object.fromEntries(l15.exerciseSet.items.map((i) => [i.id, i.promptZh]));
  assert.equal(stems['tb2l15-fill-1'], '你看，那只小（）多漂亮啊！');
  assert.equal(stems['tb2l15-fill-5'], '请您说一下他的（），我看看有没有这个人。——王大明。——不好意思，他没住在我们酒店。');
  assert.equal(stems['wb2l15-ext-1'], '你记得那本书的（）吗？');
  assert.equal(stems['wb2l15-ext-3'], '我买好（）了，我们坐车去吧。');
  for (const i of l15.exerciseSet.items.slice(0, 4)) for (const o of i.options) assert.ok(o.image && o.image.startsWith('assets/hsk2-lesson-15/'), i.id);
  assert.equal(l15.apply.tasks.length, 2);
  assert.equal(l15.selfCheckTasks.length, 5);
});

test('hsk2 lesson 15 writing set: 4 chars from writing-book page 15, stroke counts match data files', () => {
  const ws = content.writingSets.find((w) => w.id === 'writing-hsk2-l15');
  assert.ok(ws, 'writing set exists');
  assert.equal(ws.lessonId, 'hsk2-l15');
  assert.deepEqual(ws.chars.map((ch) => ch.char), ['姐', '姓', '期', '脑']);
  assert.deepEqual(ws.chars.map((ch) => ch.strokeCount), [8, 8, 12, 10]);
  for (const ch of ws.chars) {
    const data = JSON.parse(readFileSync(new URL(`../data/hanzi/${ch.char}.json`, import.meta.url)));
    assert.equal(data.strokes.length, ch.strokeCount, ch.char);
  }
  const byChar = Object.fromEntries(ws.chars.map((ch) => [ch.char, ch]));
  assert.equal(byChar['姐'].word.zh, '姐姐');
  assert.equal(byChar['姐'].sentence.zh, '姐姐昨天去了两次超市。');
  assert.equal(byChar['姓'].word.zh, '姓名');
  assert.equal(byChar['姓'].sentence.zh, '请再说一下您的姓名。');
  assert.equal(byChar['期'].word.zh, '星期');
  assert.equal(byChar['期'].sentence.zh, '我在北京玩了一个星期。');
  assert.equal(byChar['脑'].word.zh, '电脑');
  assert.equal(byChar['脑'].sentence.zh, '她左手拿着手机，右手拿着电脑。');
});

test('hsk2 lesson 15 audio review: default quick + full detail, two-reading word segments', () => {
  assert.equal(reviewQuickLabel(l15), 'Ý chính ngữ pháp + 1 câu mẫu');
  assert.equal(reviewDetailLabel(l15), '12 từ + 3 điểm ngữ pháp + 4 đoạn');
  const quick = buildReview(l15, 'quick');
  const detail = buildReview(l15, 'detail');
  assert.equal(quick.length, 22);
  assert.equal(detail.length, 139);
  for (const k of l15.knowledgePoints.filter((k) => k.kind === 'grammar')) {
    assert.ok(REVIEW_PATTERN_SPEECH[k.id], `paraphrase for ${k.id}`);
    assert.ok(detail.some((r) => r.source === k.id && r.label === 'Mẫu câu'), `detail pattern row for ${k.id}`);
  }
  const byTrack = new Map();
  for (const w of l15.prepWords) {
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

test('hsk2 lesson 15 UI: intro, summary (no summary audio), writing view', async () => {
  await route('lesson/hsk2-l15');
  const entry = $('.writing-entry');
  assert.ok(entry, 'writing entry card on lesson intro');
  assert.ok(entry.textContent.includes('姐'));
  assert.ok(entry.querySelector('a[href="#/writing/hsk2-l15"]'));
  await route('lesson/hsk2-l15/summary');
  assert.equal($('[data-summary-audio]')?.getAttribute('src'), 'audio/summary/hsk2-l15.mp3', 'summary audio card rendered');
  assert.ok(document.body.textContent.includes('Tổng kết bài'));
  assert.ok(document.body.textContent.includes('Bổ ngữ động lượng'));
  await route('writing/hsk2-l15');
  assert.equal($$('.char-card').length, 4);
  await route('writing/hsk2-l15/w-h2l15-jie');
  assert.ok(document.body.textContent.includes('BƯỚC 1'));
  assert.ok(document.body.textContent.includes('BƯỚC 6'));
  assert.ok($('.static-char').textContent.includes('姐'));
});
