import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { buildReview, REVIEW_WORD_SEGMENTS, REVIEW_PATTERN_SPEECH, reviewQuickLabel } from '../src/audio-review.js';

const content = JSON.parse(readFileSync(new URL('../data/content.json', import.meta.url)));
const l9 = content.additionalLessons.find((c) => c.lessonId === 'hsk2-l09');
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

test('hsk2 lesson 9 build: 23 sentences, 13 words in 4 groups, 8 textbook tracks + 1 workbook track', () => {
  assert.ok(l9, 'hsk2-l09 exists in additionalLessons');
  const stub = content.lessons.find((l) => l.id === 'hsk2-l09');
  assert.equal(stub.publicationStatus, 'pilot-ready');
  assert.equal(stub.titleZh, '我去买杯奶茶');
  assert.equal(l9.reader.sentences.length, 23);
  assert.deepEqual(l9.reader.passages.map((g) => g.sentenceIds.length), [7, 7, 5, 4]);
  assert.deepEqual(l9.prepWords.map((w) => w.dialogueGroup), [1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 3, 3, 4]);
  assert.deepEqual(l9.prepGroups.map((g) => g.trackId), ['trk-tb2-l09-2', 'trk-tb2-l09-4', 'trk-tb2-l09-6', 'trk-tb2-l09-8']);
  for (const w of l9.prepWords) assert.ok(w.audio && w.audio.status === 'asr-draft', w.id);
  const tracks = l9.reader.audioTracks.filter((t) => t.id.startsWith('trk-tb2-'));
  assert.equal(tracks.length, 8);
  for (const [i, t] of tracks.entries()) {
    assert.equal(t.url, `https://cdn.baulchino.com/new-hsk-books-audios/hsk-2-textbook/lesson-09/9-${i + 1}.mp3`, t.id);
  }
  const wbTrack = l9.reader.audioTracks.find((t) => t.id === 'trk-wb2-l09-1');
  assert.ok(wbTrack, 'workbook listening track registered');
  assert.equal(wbTrack.url, 'https://cdn.baulchino.com/new-hsk-books-audios/hsk-2-workbook/lesson-09/09-1.mp3');
  for (const s of l9.reader.sentences) {
    const t = tracks.find((x) => x.id === s.audio.trackId);
    assert.ok(t && s.audio.end <= t.durationSec && s.audio.start < s.audio.end, s.id);
    assert.equal(s.transcriptStatus, 'print-verified', s.id);
  }
});

test('hsk2 lesson 9 build: 3 grammar points + 2 tips + character foundation + D27 summary', () => {
  const grammar = l9.knowledgePoints.filter((k) => k.kind === 'grammar');
  assert.equal(grammar.length, 5); // 3 main grammar + 2 小语助力 tips
  const main = grammar.filter((k) => !(k.kindLabel || '').startsWith('Mẹo'));
  assert.equal(main.length, 3);
  for (const k of main) {
    assert.ok(k.useWhenVi && k.useWhenVi.length > 10, k.id);
    assert.ok(k.quickCheck && ['1', '2'].includes(k.quickCheck.answer), k.id);
  }
  const exZh = Object.fromEntries(main.map((k) => [k.id, k.examples.map((e) => e.zh)]));
  assert.deepEqual(exZh['kp-hsk2-l09-meiyou'], [
    '儿子的个子没有他那么高。',
    '昨天没有今天这么冷。',
    '这块手表没有那块好看。',
    '妹妹有姐姐高吗？',
    '那件衣服有这件好看吗？',
  ]);
  assert.deepEqual(exZh['kp-hsk2-l09-li'], [
    '咖啡店离这儿有点儿远。',
    '学校离医院不远。',
    '现在离我的生日还有三天。',
  ]);
  assert.equal(exZh['kp-hsk2-l09-duration'].length, 12);
  const f = l9.knowledgePoints.find((k) => k.kind === 'foundation-characters');
  assert.ok(f && f.title.includes('木字旁') && f.title.includes('口字旁'), 'foundation KP covers both radicals');
  assert.equal(l9.learningPath.length, 6);
  assert.equal(l9.summaryPoints.length, 5);
  for (const sp of l9.summaryPoints) assert.ok(sp.exampleZh && sp.bodyVi && sp.examplePinyin, sp.titleVi);
});

test('hsk2 lesson 9: 12 set items, 10 printed dialogue checks (D28) and 5 self-check tasks', () => {
  assert.equal(l9.exerciseSet.items.length, 12);
  const answers = Object.fromEntries([...l9.exerciseSet.items, ...l9.reader.passages.flatMap((g) => g.checkItems || [])].map((i) => [i.id, i.answer]));
  assert.deepEqual(answers, {
    'tb2l9-warm-1': '3', 'tb2l9-warm-2': '4', 'tb2l9-warm-3': '1', 'tb2l9-warm-4': '2',
    'tb2l9-fill-1': '4', 'tb2l9-fill-2': '2', 'tb2l9-fill-3': '1', 'tb2l9-fill-4': '5', 'tb2l9-fill-5': '3',
    'wb2l9-ext-1': '3', 'wb2l9-ext-2': '2', 'wb2l9-ext-3': '1',
    'tb2l9-text1-1': '1', 'tb2l9-text1-2': '3', 'tb2l9-text2-1': '2', 'tb2l9-text2-2': '3',
    'tb2l9-text3-1': '1', 'tb2l9-text3-2': '1', 'tb2l9-text4-1': '2', 'tb2l9-text4-2': '1', 'tb2l9-text4-3': '1', 'tb2l9-text4-4': '3',
  });
  const checks = l9.reader.passages.flatMap((g) => g.checkItems || []);
  assert.equal(checks.length, 10);
  const listening = checks.filter((i) => i.audioSegment);
  assert.equal(listening.length, 8);
  for (const i of listening) {
    const t = l9.reader.audioTracks.find((x) => x.id === i.audioSegment.trackId);
    assert.ok(t && i.audioSegment.end <= t.durationSec, i.id);
    assert.ok(i.promptVi.includes('Câu hỏi nghe hiểu'), i.id);
  }
  for (const i of [...l9.exerciseSet.items, ...checks]) assert.ok(i.answerEvidence && i.answerEvidence.length > 20, i.id);
  const q = Object.fromEntries(checks.map((i) => [i.id, i.promptZh]));
  assert.equal(q['tb2l9-text1-1'], '王一雪为什么想给儿子买裤子？');
  assert.equal(q['tb2l9-text2-2'], '刘明现在想去哪儿？');
  assert.equal(q['tb2l9-text4-1'], '王一雪和刘明给儿子买了几件衣服。');
  assert.equal(q['tb2l9-text4-4'], '王一雪和刘明去哪儿坐了坐？');
  const stems = Object.fromEntries(l9.exerciseSet.items.map((i) => [i.id, i.promptZh]));
  assert.equal(stems['tb2l9-fill-1'], '你女儿十多岁，（）这么高啊！');
  assert.equal(stems['tb2l9-fill-2'], '咖啡店不远，我们是（）过去的。');
  assert.equal(stems['tb2l9-fill-3'], '我们住的酒店（）有个公交站，那儿有到火车站的公交车。');
  assert.equal(stems['tb2l9-fill-4'], 'A：我也喜欢（）的茶杯，你是在哪儿买的？B：我是在公司门口那家商店买的。');
  assert.equal(stems['tb2l9-fill-5'], 'A：虽然今天的工作也不少，但是我觉得没有昨天（）累。B：那我们出去走一走吧。');
  assert.equal(stems['wb2l9-ext-1'], '您好，这个（）多少钱？');
  assert.equal(stems['wb2l9-ext-2'], '我认识那个（），我们是同学。');
  assert.equal(stems['wb2l9-ext-3'], '我有点儿累了，我们去（）里休息一下吧。');
  for (const i of l9.exerciseSet.items.slice(0, 4)) for (const o of i.options) assert.ok(o.image && o.image.startsWith('assets/hsk2-lesson-09/'), i.id);
  assert.equal(l9.apply.tasks.length, 2);
  assert.equal(l9.selfCheckTasks.length, 5);
});

test('hsk2 lesson 9 writing set: 4 chars from writing-book page 9, stroke counts match data files', () => {
  const ws = content.writingSets.find((w) => w.id === 'writing-hsk2-l09');
  assert.ok(ws, 'writing set exists');
  assert.equal(ws.lessonId, 'hsk2-l09');
  assert.deepEqual(ws.chars.map((ch) => ch.char), ['校', '样', '吃', '喝']);
  assert.deepEqual(ws.chars.map((ch) => ch.strokeCount), [10, 10, 6, 12]);
  for (const ch of ws.chars) {
    const data = JSON.parse(readFileSync(new URL(`../data/hanzi/${ch.char}.json`, import.meta.url)));
    assert.equal(data.strokes.length, ch.strokeCount, ch.char);
  }
  const byChar = Object.fromEntries(ws.chars.map((ch) => [ch.char, ch]));
  assert.equal(byChar['校'].word.zh, '学校');
  assert.equal(byChar['校'].sentence.zh, '我家离学校不远。');
  assert.equal(byChar['样'].word.zh, '这样');
  assert.equal(byChar['样'].sentence.zh, '我没穿过这样的衣服。');
  assert.equal(byChar['吃'].word.zh, '好吃');
  assert.equal(byChar['吃'].sentence.zh, '我觉得饺子没有包子好吃。');
  assert.equal(byChar['喝'].word.zh, '好喝');
  assert.equal(byChar['喝'].sentence.zh, '我觉得奶茶没有咖啡好喝。');
});

test('hsk2 lesson 9 audio review: story-arc quick + full detail follow L3/L8 pattern cleanly', () => {
  assert.equal(reviewQuickLabel(l9), 'Từ vựng theo mạch chuyện + 4 câu xương sống');
  const quick = buildReview(l9, 'quick');
  const detail = buildReview(l9, 'detail');
  assert.ok(quick.length >= 20 && detail.length > quick.length);
  for (const k of l9.knowledgePoints.filter((k) => k.kind === 'grammar')) {
    assert.ok(REVIEW_PATTERN_SPEECH[k.id], `paraphrase for ${k.id}`);
    assert.ok(detail.some((r) => r.source === k.id && r.label === 'Mẫu câu'), `detail pattern row for ${k.id}`);
  }
  const byTrack = new Map();
  for (const w of l9.prepWords) {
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

test('hsk2 lesson 9 UI: intro, knowledge, exercises, summary with dynamic writing reminder, writing view', async () => {
  await route('lesson/hsk2-l09');
  const entry = $('.writing-entry');
  assert.ok(entry, 'writing entry card on lesson intro');
  assert.ok(entry.textContent.includes('校'));
  assert.ok(entry.querySelector('a[href="#/writing/hsk2-l09"]'));
  await route('lesson/hsk2-l09/summary');
  assert.equal(l9.summaryAudio, 'audio/summary/hsk2-l09.mp3');
  const sumMp3Path = new URL(`../${l9.summaryAudio}`, import.meta.url);
  assert.ok(existsSync(sumMp3Path) && statSync(sumMp3Path).size > 10000, 'generated summary mp3 exists');
  const sumAudioEl = $('[data-summary-audio]');
  assert.ok(sumAudioEl, 'summary audio card player rendered');
  assert.equal(sumAudioEl.getAttribute('src'), 'audio/summary/hsk2-l09.mp3');
  assert.ok(document.body.textContent.includes('Nhắc nhớ 4 chữ Hán viết tay theo bộ thủ: 木 và 口'));
  assert.ok(document.body.textContent.includes('Ôn viết 4 chữ 校、样、吃、喝'));
  await route('writing/hsk2-l09');
  assert.equal($$('.char-card').length, 4);
  await route('writing/hsk2-l09/w-h2l9-xiao');
  assert.ok(document.body.textContent.includes('BƯỚC 1'));
  assert.ok(document.body.textContent.includes('BƯỚC 6'));
  assert.ok($('.static-char').textContent.includes('校'));
});
