import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { buildReview, REVIEW_WORD_SEGMENTS, REVIEW_PATTERN_SPEECH, reviewQuickLabel, reviewDetailLabel } from '../src/audio-review.js';

const content = JSON.parse(readFileSync(new URL('../data/content.json', import.meta.url)));
const l14 = content.additionalLessons.find((c) => c.lessonId === 'hsk2-l14');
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


test('hsk2 lesson 14 build: 23 sentences, 12 words in 4 groups, 8 textbook tracks + 1 workbook track', () => {
  assert.ok(l14, 'hsk2-l14 exists in additionalLessons');
  const stub = content.lessons.find((l) => l.id === 'hsk2-l14');
  assert.equal(stub.publicationStatus, 'pilot-ready');
  assert.equal(stub.titleZh, '一个人过年多没意思啊');
  assert.equal(stub.textbookAudioTrackCount, 8);
  assert.equal(stub.workbookAudioTrackCount, 1);
  assert.deepEqual(stub.grammarIds, l14.knowledgePoints.map((k) => k.id));
  assert.equal(l14.reader.sentences.length, 23);
  assert.deepEqual(l14.reader.passages.map((g) => g.sentenceIds.length), [5, 7, 7, 4]);
  assert.deepEqual(l14.prepWords.map((w) => w.dialogueGroup), [1, 1, 2, 2, 2, 2, 3, 3, 3, 4, 4, 4]);
  assert.deepEqual(l14.prepGroups.map((g) => g.trackId), ['trk-tb2-l14-2', 'trk-tb2-l14-4', 'trk-tb2-l14-6', 'trk-tb2-l14-8']);
  for (const w of l14.prepWords) assert.ok(w.audio && w.audio.status === 'asr-draft', w.id);
  const tracks = l14.reader.audioTracks.filter((t) => t.id.startsWith('trk-tb2-'));
  assert.equal(tracks.length, 8);
  for (const [i, t] of tracks.entries()) {
    assert.equal(t.url, `https://cdn.baulchino.com/new-hsk-books-audios/hsk-2-textbook/lesson-14/14-${i + 1}.mp3`, t.id);
  }
  const wbTrack = l14.reader.audioTracks.find((t) => t.id === 'trk-wb2-l14-1');
  assert.ok(wbTrack, 'workbook listening track registered');
  assert.equal(wbTrack.url, 'https://cdn.baulchino.com/new-hsk-books-audios/hsk-2-workbook/lesson-14/14-1.mp3');
  for (const s of l14.reader.sentences) {
    const t = tracks.find((x) => x.id === s.audio.trackId);
    assert.ok(t && s.audio.end <= t.durationSec && s.audio.start < s.audio.end, s.id);
    assert.equal(s.transcriptStatus, 'print-verified', s.id);
  }
  // summary audio is intentionally not part of this round (script approval pending)
  assert.equal(l14.summaryAudio, 'audio/summary/hsk2-l14.mp3');
});

test('hsk2 lesson 14 build: 3 grammar points + 1 tip + character foundation + D27 summary', () => {
  const grammar = l14.knowledgePoints.filter((k) => k.kind === 'grammar');
  assert.equal(grammar.length, 4); // 3 main grammar + 1 小语助力 tip
  const main = grammar.filter((k) => !(k.kindLabel || '').startsWith('Mẹo'));
  assert.equal(main.length, 3);
  for (const k of main) {
    assert.ok(k.useWhenVi && k.useWhenVi.length > 10, k.id);
    assert.ok(k.quickCheck && ['1', '2'].includes(k.quickCheck.answer), k.id);
  }
  const exZh = Object.fromEntries(main.map((k) => [k.id, k.examples.map((e) => e.zh)]));
  assert.deepEqual(exZh['kp-hsk2-l14-cunxian2'], [
    '你家楼下站着一个人。',
    '爸爸手里拿着一杯咖啡。',
    '那间教室里坐着不少学生。',
  ]);
  assert.deepEqual(exZh['kp-hsk2-l14-duo'], [
    '你一个人在这儿多没意思啊！',
    '我们一起去多好啊！',
    '多好看啊！买这件吧。',
  ]);
  assert.deepEqual(exZh['kp-hsk2-l14-quxiang'], [
    '她经常跑上来找我玩。',
    '楼不高，我们走上去吧。',
    '一听到老师叫他的名字，他就站起来了。',
    '同学们都走出教室去了。',
    '妈妈让我买回一些菜来。',
    '白家月从书包里找出来一个漂亮的本子。',
  ]);
  const f = l14.knowledgePoints.find((k) => k.kind === 'foundation-characters');
  assert.ok(f && f.title.includes('目字旁') && f.title.includes('立字旁'), 'foundation KP covers both radicals');
  assert.equal(l14.learningPath.length, 6);
  assert.equal(l14.summaryPoints.length, 5);
  for (const sp of l14.summaryPoints) assert.ok(sp.exampleZh && sp.bodyVi && sp.examplePinyin, sp.titleVi);
});

test('hsk2 lesson 14: 12 set items, 10 printed dialogue checks (D28) and 5 self-check tasks', () => {
  assert.equal(l14.exerciseSet.items.length, 12);
  const answers = Object.fromEntries([...l14.exerciseSet.items, ...l14.reader.passages.flatMap((g) => g.checkItems || [])].map((i) => [i.id, i.answer]));
  assert.deepEqual(answers, {
    'tb2l14-warm-1': '1', 'tb2l14-warm-2': '2', 'tb2l14-warm-3': '3', 'tb2l14-warm-4': '4',
    'tb2l14-fill-1': '5', 'tb2l14-fill-2': '2', 'tb2l14-fill-3': '3', 'tb2l14-fill-4': '4', 'tb2l14-fill-5': '1',
    'wb2l14-ext-1': '1', 'wb2l14-ext-2': '3', 'wb2l14-ext-3': '2',
    'tb2l14-text1-1': '3', 'tb2l14-text1-2': '1', 'tb2l14-text2-1': '1', 'tb2l14-text2-2': '2',
    'tb2l14-text3-1': '1', 'tb2l14-text3-2': '2', 'tb2l14-text4-1': '2', 'tb2l14-text4-2': '2', 'tb2l14-text4-3': '2', 'tb2l14-text4-4': '2',
  });
  const checks = l14.reader.passages.flatMap((g) => g.checkItems || []);
  assert.equal(checks.length, 10);
  for (const i of checks) {
    const t = l14.reader.audioTracks.find((x) => x.id === i.audioSegment.trackId);
    assert.ok(t && i.audioSegment.end <= t.durationSec, i.id);
  }
  for (const i of [...l14.exerciseSet.items, ...checks]) assert.ok(i.answerEvidence && i.answerEvidence.length > 20, i.id);
  const q = Object.fromEntries(checks.map((i) => [i.id, i.promptZh]));
  assert.equal(q['tb2l14-text1-1'], '李文看见哪儿有一个人？');
  assert.equal(q['tb2l14-text2-1'], '杨同乐为什么来找王一飞？');
  assert.equal(q['tb2l14-text4-1'], '王一飞很喜欢唱歌跳舞。');
  assert.equal(q['tb2l14-text4-4'], '是谁介绍王一飞和杨同乐认识的？');
  const stems = Object.fromEntries(l14.exerciseSet.items.map((i) => [i.id, i.promptZh]));
  assert.equal(stems['tb2l14-fill-1'], '他儿子的（）大大的，很漂亮。');
  assert.equal(stems['tb2l14-fill-5'], '您好！请问，就您一（）吗？——还有个朋友，他一来我们就点菜。');
  assert.equal(stems['wb2l14-ext-1'], '你们班有多少个（）？');
  assert.equal(stems['wb2l14-ext-3'], '你看，（）站着一个人，手里还拿着花。是来找你的吗？');
  for (const i of l14.exerciseSet.items.slice(0, 4)) for (const o of i.options) assert.ok(o.image && o.image.startsWith('assets/hsk2-lesson-14/'), i.id);
  assert.equal(l14.apply.tasks.length, 2);
  assert.equal(l14.selfCheckTasks.length, 5);
});

test('hsk2 lesson 14 writing set: 3 chars from writing-book page 14, stroke counts match data files', () => {
  const ws = content.writingSets.find((w) => w.id === 'writing-hsk2-l14');
  assert.ok(ws, 'writing set exists');
  assert.equal(ws.lessonId, 'hsk2-l14');
  assert.deepEqual(ws.chars.map((ch) => ch.char), ['眼', '睡', '站']);
  assert.deepEqual(ws.chars.map((ch) => ch.strokeCount), [11, 13, 10]);
  for (const ch of ws.chars) {
    const data = JSON.parse(readFileSync(new URL(`../data/hanzi/${ch.char}.json`, import.meta.url)));
    assert.equal(data.strokes.length, ch.strokeCount, ch.char);
  }
  const byChar = Object.fromEntries(ws.chars.map((ch) => [ch.char, ch]));
  assert.equal(byChar['眼'].word.zh, '眼睛');
  assert.equal(byChar['眼'].sentence.zh, '你看，那个女孩儿的眼睛多大啊！');
  assert.equal(byChar['睡'].word.zh, '睡觉');
  assert.equal(byChar['睡'].sentence.zh, '她睡觉睡得很晚。');
  assert.equal(byChar['站'].word.zh, '站着');
  assert.equal(byChar['站'].sentence.zh, '门口站着一个人。');
  assert.equal(byChar['站'].word2.zh, '火车站');
  assert.equal(byChar['站'].sentence2.zh, '火车站里有很多人。');
});

test('hsk2 lesson 14 audio review: default quick + full detail, two-reading word segments', () => {
  assert.equal(reviewQuickLabel(l14), 'Ý chính ngữ pháp + 1 câu mẫu');
  assert.equal(reviewDetailLabel(l14), '12 từ + 4 điểm ngữ pháp + 4 đoạn');
  const quick = buildReview(l14, 'quick');
  const detail = buildReview(l14, 'detail');
  assert.equal(quick.length, 38);
  assert.equal(detail.length, 175);
  for (const k of l14.knowledgePoints.filter((k) => k.kind === 'grammar')) {
    assert.ok(REVIEW_PATTERN_SPEECH[k.id], `paraphrase for ${k.id}`);
    assert.ok(detail.some((r) => r.source === k.id && r.label === 'Mẫu câu'), `detail pattern row for ${k.id}`);
  }
  const byTrack = new Map();
  for (const w of l14.prepWords) {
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

test('hsk2 lesson 14 UI: intro, summary (no summary audio), writing view', async () => {
  await route('lesson/hsk2-l14');
  const entry = $('.writing-entry');
  assert.ok(entry, 'writing entry card on lesson intro');
  assert.ok(entry.textContent.includes('眼'));
  assert.ok(entry.querySelector('a[href="#/writing/hsk2-l14"]'));
  await route('lesson/hsk2-l14/summary');
  assert.equal($('[data-summary-audio]')?.getAttribute('src'), 'audio/summary/hsk2-l14.mp3', 'summary audio card rendered');
  assert.ok(document.body.textContent.includes('Tổng kết bài'));
  assert.ok(document.body.textContent.includes('Câu tồn tại'));
  await route('writing/hsk2-l14');
  assert.equal($$('.char-card').length, 3);
  await route('writing/hsk2-l14/w-h2l14-yan');
  assert.ok(document.body.textContent.includes('BƯỚC 1'));
  assert.ok(document.body.textContent.includes('BƯỚC 6'));
  assert.ok($('.static-char').textContent.includes('眼'));
});
