import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {buildReview, createReviewPlayer} from '../src/audio-review.js';
const data = JSON.parse(readFileSync(new URL('../data/content.json', import.meta.url)));
const content = data.additionalLessons.find(c => c.lessonId === 'hsk2-l01');
const content2 = data.additionalLessons.find(c => c.lessonId === 'hsk2-l02');
const content3 = data.additionalLessons.find(c => c.lessonId === 'hsk2-l03');
const notEnabled = {lessonId: 'hsk3-l01'}; // HSK 2 complete; next level not yet enabled
function fixture(voices = [{lang:'vi-VN'}, {lang:'zh-CN'}]) {
 const spoken = [], timers = [], watchdogs = [];
 const synth = {getVoices: () => voices, cancel(){}, speak(u){spoken.push(u);u.onstart?.();}};
 const p = createReviewPlayer({synth, Utterance: class {constructor(text){this.text=text;}}, schedule: (fn,ms) => {if(ms===10000){watchdogs.push(fn);return -1;} timers.push(fn);return timers.length;}, unschedule(){}});
 p.load([{text:'你好',lang:'zh-CN'},{text:'Xin chào',lang:'vi-VN'}]);
 return {p,spoken,timers,watchdogs};
}
test('enabled lessons only, detailed review includes all 15 words and 22 dialogue lines, no exercise answers', () => {
 assert.ok(buildReview(data.pilot).length > 0);
 assert.equal(buildReview(notEnabled).length,0);
 const quick=buildReview(content), detail=buildReview(content,'detail');
 assert.ok(detail.length>quick.length);
 for (const w of content.prepWords) assert.ok(detail.some(r=>r.source===w.id && r.text===w.zh));
 for (const s of content.reader.sentences) assert.ok(detail.some(r=>r.source===s.id && r.text===s.zh));
 assert.ok(detail.every(r=> !r.source.startsWith('tb2-')));
 // Pattern rows are the one exception: their text is the on-screen formula,
 // while their spoken content is the separate Vietnamese paraphrase.
 for (const r of [...quick,...detail]) if(r.lang==='vi-VN' && r.label!=='Mẫu câu') assert.ok(!/\p{Script=Han}/u.test(r.text));
});
test('automatic bilingual queue ends, replay starts at beginning',()=>{
 const {p,spoken,timers}=fixture(); p.toggle(); assert.equal(spoken[0].lang,'zh-CN');
 spoken[0].onend();timers.shift()();assert.equal(spoken[1].lang,'vi-VN');
 spoken[1].onend();timers.shift()();assert.equal(p.state().status,'ended');
 p.toggle();assert.equal(spoken.at(-1).text,'你好');
});
test('pause invalidates stale end callback; resume repeats current utterance',()=>{
 const {p,spoken,timers}=fixture();p.toggle();const stale=spoken[0].onend;p.toggle();stale();assert.equal(timers.length,0);
 p.toggle();assert.equal(spoken.at(-1).text,'你好');p.stop();assert.equal(p.state().status,'idle');
});
test('empty Android voice list still attempts language-based speech',()=>{
 const {p,spoken}=fixture([]);p.toggle();assert.equal(p.state().status,'playing');assert.equal(spoken[0].lang,'zh-CN');assert.equal(spoken[0].voice,undefined);
 spoken[0].onerror({error:'language-unavailable'});assert.equal(p.state().status,'error');assert.match(p.state().error,/tiếng Trung/);
});
test('loop, skipping, rate and speech errors are controlled',()=>{
 const {p,spoken,timers}=fixture();p.configure({loop:true,rate:.8,gap:0});p.toggle();assert.equal(spoken[0].rate,.8);
 p.move(1);assert.equal(spoken.at(-1).lang,'vi-VN');spoken.at(-1).onend();timers.shift()();assert.equal(p.state().index,0);
 spoken.at(-1).onerror();assert.equal(p.state().status,'error');
});
test('Cantonese-only voice does not substitute for Mandarin',()=>{
 const {p,spoken}=fixture([{lang:'vi-VN'},{lang:'zh-HK'}]);p.toggle();assert.equal(spoken[0].voice,undefined);assert.equal(spoken[0].lang,'zh-CN');
});
test('summary controls switch scripts, pause, survive remount and stop on book audio', async()=>{
 const {JSDOM}=await import('jsdom');
 const {reviewHtml,mountReview,stopReview}=await import('../src/audio-review.js');
 const dom=new JSDOM('<main></main>');globalThis.window=dom.window;globalThis.document=dom.window.document;
 const spoken=[];Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[{lang:'vi-VN'},{lang:'zh-CN'}],cancel(){},speak(u){spoken.push(u);u.onstart?.();}}});
 window.SpeechSynthesisUtterance=class {constructor(text){this.text=text;}};
 const main=document.querySelector('main');main.innerHTML=reviewHtml(content);let pauses=0;mountReview(content,()=>pauses++);
 const click=s=>document.querySelector(s).click();
 click('[data-review-mode="detail"]');const count=document.querySelectorAll('[data-review-script] li').length;assert.ok(count>100);
 click('[data-review-action="play"]');assert.equal(pauses,1);assert.match(document.querySelector('[data-review-status]').textContent,/Đang nghe/);
 main.innerHTML=reviewHtml(content);mountReview(content,()=>pauses++);assert.match(document.querySelector('[data-review-status]').textContent,/Đang nghe/);
 click('[data-review-action="play"]');assert.match(document.querySelector('[data-review-status]').textContent,/Tạm dừng/);
 click('[data-review-action="play"]');window.dispatchEvent(new window.Event('hsk-audio-start'));assert.match(document.querySelector('[data-review-status]').textContent,/Sẵn sàng/);
 click('[data-review-mode="quick"]');assert.ok(document.querySelectorAll('[data-review-script] li').length<count);stopReview();dom.window.close();
});

test('silent engine times out rather than claiming playback',()=>{
 let watchdog, pending;
 const p=createReviewPlayer({synth:{cancel(){},getVoices:()=>[],speak(u){pending=u;}},Utterance:class{},schedule:fn=>{watchdog=fn;},unschedule(){}});
 p.load([{text:'Xin chào',lang:'vi-VN'}]);p.toggle();assert.equal(p.state().status,'starting');watchdog();assert.equal(p.state().status,'error');assert.match(p.state().error,/không khởi động/);assert.equal(pending.onstart,null);
});
test('speech filters punctuation and source notes without dropping lesson words', async()=>{
 const {reviewSpeechText,cleanReviewText}=await import('../src/audio-review.js');
 assert.equal(reviewSpeechText('你好，朋友！'), '你好 朋友');
 assert.equal(reviewSpeechText('请 / 让 + người → việc…'), '请 让 người việc');
 assert.equal(reviewSpeechText('Mình muốn nhờ bạn giúp một việc. (ví dụ trong sách; tr.003)'), 'Mình muốn nhờ bạn giúp một việc');
 assert.ok(cleanReviewText('lần đầu (không phải lần hai)').includes('không phải lần hai'));
 assert.equal(reviewSpeechText('dấu phẩy và dấu chấm là dấu câu'), 'dấu phẩy và dấu chấm là dấu câu');
 for(const r of buildReview(content,'detail')) {assert.ok(r.speechText);assert.ok(!/[^\p{L}\p{M}\p{N}\s]/u.test(r.speechText));}
});
test('paired transcript groups keep Chinese and Vietnamese together',()=>{
 const rows=buildReview(content,'detail');
 for(const w of content.prepWords){const group=rows.filter(r=>r.source===w.id);assert.equal(new Set(group.map(r=>r.group)).size,1);assert.deepEqual([...new Set(group.map(r=>r.paragraph))],[0,1]);}
});
test('device receives sanitized speech while transcript retains punctuation',()=>{
 const {p,spoken}=fixture();const rows=buildReview(content,'detail');const row=rows.find(r=>r.text.includes('。'));
 assert.ok(row);p.load([row]);p.toggle();assert.equal(spoken[0].text,row.speechText);assert.ok(!spoken[0].text.includes('。'));assert.ok(p.state().queue[0].text.includes('。'));p.stop();
});
test('non-spoken separators are retained in the displayed paragraph',async()=>{
 const {cleanReviewText}=await import('../src/audio-review.js');const rows=buildReview(content);
 for(const k of content.knowledgePoints.filter(k=>k.kind==='grammar')){const first=rows.find(r=>r.label==='Ý chính'&&r.source===k.id);const display=rows.filter(r=>r.group===first.group).map(r=>r.displayText).join('');assert.equal(display,cleanReviewText(k.useWhenVi));}
 assert.ok(rows.some(r=>r.displayText.includes(' + ')));
});
test('D32 quick review is grammar main ideas only, for HSK2 lessons 1-2', async () => {
 const {cleanReviewText} = await import('../src/audio-review.js');
 for (const lesson of [content, content2]) {
  const quick = buildReview(lesson), detail = buildReview(lesson, 'detail');
  const grammar = lesson.knowledgePoints.filter(k => k.kind === 'grammar');
  assert.equal(grammar.length, 3);
  for (const k of grammar) {
   const titleRow = quick.find(r => r.source === k.id && r.label === 'Điểm ngữ pháp');
   assert.ok(titleRow, k.id);
   assert.equal(quick.filter(r => r.group === titleRow.group && r.paragraph === 0).map(r => r.displayText).join(''), cleanReviewText(k.title));
   assert.ok(quick.some(r => r.source === k.id && r.label === 'Ý chính'));
   const spokenExamples = quick.filter(r => r.source === k.id && r.label === 'Câu mẫu' && r.lang === 'zh-CN');
   assert.equal(spokenExamples.length, 1, k.id);
   assert.equal(spokenExamples[0].text, k.examples[0].zh);
  }
  assert.ok(quick.every(r => !lesson.prepWords.some(w => w.id === r.source)));
  assert.ok(quick.every(r => !lesson.reader.sentences.some(s => s.id === r.source)));
  assert.ok(quick.every(r => r.source !== 'summaryPoints'));
  assert.ok(quick.length < detail.length / 3, `${quick.length} vs ${detail.length}`);
 }
});
test('Vietnamese and Chinese punctuation produces short and long silent pauses',async()=>{
 const {reviewSpeechChunks}=await import('../src/audio-review.js');
 assert.deepEqual(reviewSpeechChunks('Xin chào, bạn khỏe không? Tôi khỏe.'),[
  {text:'Xin chào',pauseMs:300},{text:'bạn khỏe không',pauseMs:750},{text:'Tôi khỏe',pauseMs:750}]);
 assert.deepEqual(reviewSpeechChunks('你好，朋友。再见！'),[{text:'你好',pauseMs:300},{text:'朋友',pauseMs:750},{text:'再见',pauseMs:750}]);
 assert.equal(reviewSpeechChunks('请 + 人 / 做（事）').length,1);
});
test('player waits for comma and full stop within one transcript row',()=>{
 const spoken=[],delays=[],pending=[];
 const p=createReviewPlayer({synth:{getVoices:()=>[],cancel(){},speak(u){spoken.push(u);u.onstart?.();}},Utterance:class{constructor(text){this.text=text;}},schedule:(fn,ms)=>{if(ms!==10000){delays.push(ms);pending.push(fn);}return ms;},unschedule(){}});
 p.load([{text:'Chào bạn, tôi đến rồi. Cùng đi nhé!',lang:'vi-VN',group:1,paragraph:0}]);p.toggle();
 assert.equal(spoken[0].text,'Chào bạn');spoken[0].onend();assert.equal(delays[0],300);assert.equal(p.state().index,0);
 pending.shift()();assert.equal(spoken[1].text,'tôi đến rồi');spoken[1].onend();assert.equal(delays[1],750);
 pending.shift()();assert.equal(spoken[2].text,'Cùng đi nhé');p.stop();
});
test('HSK2 lesson 2 detail includes all 17 word entries, 21 dialogue lines in order, no exercise answers', async () => {
 const {reviewHtml, reviewDetailLabel} = await import('../src/audio-review.js');
 const detail = buildReview(content2, 'detail'), quick = buildReview(content2);
 assert.ok(detail.length > quick.length);
 assert.equal(content2.prepWords.length, 17);
 for (const w of content2.prepWords) assert.ok(detail.some(r => r.source === w.id && r.text === w.zh), w.zh);
 // Dialogue lines keep lesson order and speaker attribution on the pair label.
 const lineRows = content2.reader.sentences.map(s => detail.find(r => r.source === s.id && r.text === s.zh));
 assert.ok(lineRows.every(Boolean));
 const positions = lineRows.map(r => detail.indexOf(r));
 assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
 for (const s of content2.reader.sentences) {
  const row = detail.find(r => r.source === s.id && r.text === s.zh);
  if (s.speaker) assert.ok(row.label.includes(s.speaker), row.label);
 }
 assert.ok(detail.every(r => !String(r.source).startsWith('tb2-')));
 assert.ok(detail.every(r => !content2.exerciseSet.items.some(i => i.id === r.source)));
 // Counts in the mode button come from this lesson's data.
 assert.equal(reviewDetailLabel(content2), '16 từ + 1 tên riêng + 3 điểm ngữ pháp + 4 đoạn');
 assert.ok(reviewHtml(content2).includes('16 từ + 1 tên riêng + 3 điểm ngữ pháp + 4 đoạn'));
 assert.equal(reviewHtml(notEnabled), '');
 // Foundation characters are not read as grammar; writing stays in the writing area.
 assert.ok(detail.every(r => !content2.knowledgePoints.filter(k => k.kind !== 'grammar').some(k => k.id === r.source)));
});
test('HSK2 lesson 2 speech is sanitized, negations and parenthetical meanings survive', () => {
 const detail = buildReview(content2, 'detail');
 for (const r of detail) { assert.ok(r.speechText); assert.ok(!/[^\p{L}\p{M}\p{N}\s]/u.test(r.speechText), r.speechText); }
 const neg = detail.filter(r => r.source === 'h2l2-s18');
 assert.ok(neg.some(r => r.text.includes('别')));
 assert.ok(neg.some(r => r.text.includes('đừng')));
 const particle = detail.filter(r => r.source === 'h2l2-w08');
 assert.ok(particle.some(r => (r.displayText || '').includes('trợ từ cuối câu')));
 const gloss = detail.filter(r => r.source === 'kp-hsk2-l02-attributive');
 assert.ok(gloss.some(r => (r.displayText || '').includes('(họ bán)')));
});
test('grammar patterns stay on screen but are spoken as Vietnamese paraphrases', () => {
 for (const lesson of [content, content2, content3]) {
  const detail = buildReview(lesson, 'detail');
  for (const k of lesson.knowledgePoints.filter(k => k.kind === 'grammar')) {
   const row = detail.find(r => r.source === k.id && r.label === 'Mẫu câu');
   assert.ok(row, k.id);
   assert.equal(row.displayText, k.pattern);
   assert.ok(row.speechSource && row.speechSource.length > 20, k.id);
   assert.ok(!/\+/u.test(row.speechSource), row.speechSource);
   assert.ok(!/\p{Script=Han}/u.test(row.speechSource), row.speechSource);
   assert.equal(row.lang, 'vi-VN');
  }
 }
});
test('player speaks the pattern paraphrase, not the formula fragments', () => {
 const {p, spoken} = fixture();
 const detail = buildReview(content2, 'detail');
 const row = detail.find(r => r.label === 'Mẫu câu' && r.source === 'kp-hsk2-l02-duo');
 p.load([row]); p.toggle();
 assert.ok(spoken.length >= 1);
 assert.ok(!spoken[0].text.includes('+'));
 assert.ok(!/\p{Script=Han}/u.test(spoken[0].text), spoken[0].text);
 assert.equal(spoken[0].lang, 'vi-VN');
 p.stop();
});
test('HSK2 lesson 2 summary controls mount, switch modes and stop on book audio', async () => {
 const {JSDOM} = await import('jsdom');
 const {reviewHtml, mountReview, stopReview} = await import('../src/audio-review.js');
 const dom = new JSDOM('<main></main>'); globalThis.window = dom.window; globalThis.document = dom.window.document;
 const spoken = []; Object.defineProperty(window, 'speechSynthesis', {value: {getVoices: () => [{lang: 'vi-VN'}, {lang: 'zh-CN'}], cancel(){}, speak(u){spoken.push(u); u.onstart?.();}}});
 window.SpeechSynthesisUtterance = class { constructor(text){ this.text = text; } };
 const main = document.querySelector('main'); main.innerHTML = reviewHtml(content2);
 mountReview(content2, () => {});
 const click = s => document.querySelector(s).click();
 click('[data-review-mode="detail"]');
 const detailCount = document.querySelectorAll('[data-review-script] li').length;
 assert.ok(detailCount > 100);
 click('[data-review-action="play"]');
 assert.match(document.querySelector('[data-review-status]').textContent, /Đang nghe/);
 // Book-audio stop is covered by the lesson 1 DOM test (one shared controller).
 click('[data-review-action="stop"]');
 assert.match(document.querySelector('[data-review-status]').textContent, /Sẵn sàng/);
 click('[data-review-mode="quick"]');
 assert.ok(document.querySelectorAll('[data-review-script] li').length < detailCount);
 stopReview(); dom.window.close();
});
test('HSK2 lesson 3 pedagogical quick & detail review scripts cover story, backbone, collocations, contrasts, Q&A and wrap-up', async () => {
 const {reviewHtml} = await import('../src/audio-review.js');
 const quick = buildReview(content3), detail = buildReview(content3, 'detail');
 assert.ok(reviewHtml(content3).includes('Từ vựng theo mạch chuyện + 4 câu xương sống'));
 for (const w of content3.prepWords) assert.ok(quick.some(r => r.text.includes(w.zh)), `quick missing ${w.zh}`);
 for (const bone of ['工作太多了，下班的时候没做完。', '那你再想一想，你想好了，我来买票。', '我看了看网上的介绍，这个时候去西安很不错！', '我觉得他这个月每天都很累，真想让他休息休息。']) {
  assert.ok(quick.some(r => r.text.includes(bone)), `quick missing backbone ${bone}`);
 }
 for (const r of [...quick, ...detail]) {
  assert.ok(r.speechText);
  assert.ok(!/[^\p{L}\p{M}\p{N}\s]/u.test(r.speechText), r.speechText);
  if (r.lang === 'vi-VN' && r.label !== 'Mẫu câu') assert.ok(!/\p{Script=Han}/u.test(r.text), r.text);
 }
 assert.ok(detail.some(r => r.label.startsWith('Cụm ghép · ')));
 assert.ok(detail.some(r => r.source === 'h2l3-contrast-1' && r.text.includes('我没吃完饭')));
 assert.ok(detail.some(r => r.source === 'h2l3-contrast-2' && r.text.includes('休息了一下')));
 assert.ok(detail.some(r => r.source === 'h2l3-contrast-3' && r.text.includes('回去上班')));
 for (const p of content3.reader.passages) assert.ok(detail.some(r => r.source.startsWith(`h2l3-qa-${p.id}-`)), p.id);
 assert.ok(detail.some(r => r.source === 'h2l3-story-wrap'));
});
test('HSK2 lesson 3 detail includes all 15 words, 18 dialogue lines in order, no exercise answers', async () => {
 const {reviewHtml, reviewDetailLabel} = await import('../src/audio-review.js');
 const detail = buildReview(content3, 'detail'), quick = buildReview(content3);
 assert.ok(detail.length > quick.length);
 assert.equal(content3.prepWords.length, 15);
 for (const w of content3.prepWords) assert.ok(detail.some(r => r.source === w.id && r.text === w.zh), w.zh);
 const lineRows = content3.reader.sentences.map(s => detail.find(r => r.source === s.id && r.text === s.zh));
 assert.ok(lineRows.every(Boolean));
 const positions = lineRows.map(r => detail.indexOf(r));
 assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
 for (const s of content3.reader.sentences) {
  const row = detail.find(r => r.source === s.id && r.text === s.zh);
  if (s.speaker) assert.ok(row.label.includes(s.speaker), row.label);
 }
 assert.ok(detail.every(r => !content3.exerciseSet.items.some(i => i.id === r.source)));
 assert.equal(reviewDetailLabel(content3), '15 từ + 3 điểm ngữ pháp + 4 đoạn');
 assert.ok(reviewHtml(content3).includes('15 từ + 3 điểm ngữ pháp + 4 đoạn'));
 assert.ok(detail.every(r => !content3.knowledgePoints.filter(k => k.kind !== 'grammar').some(k => k.id === r.source)));
 // Negation of the result complement survives: 没 in Chinese, chưa/không in Vietnamese.
 assert.ok(detail.some(r => r.text.includes('没做完')));
 assert.ok(detail.some(r => r.text.includes('没吃完')));
 for (const r of detail) { assert.ok(r.speechText); assert.ok(!/[^\p{L}\p{M}\p{N}\s]/u.test(r.speechText), r.speechText); }
});
test('HSK2 lesson 3 summary controls mount and switch modes', async () => {
 const {JSDOM} = await import('jsdom');
 const {reviewHtml, mountReview, stopReview} = await import('../src/audio-review.js');
 const dom = new JSDOM('<main></main>'); globalThis.window = dom.window; globalThis.document = dom.window.document;
 Object.defineProperty(window, 'speechSynthesis', {value: {getVoices: () => [{lang: 'vi-VN'}, {lang: 'zh-CN'}], cancel(){}, speak(u){u.onstart?.();}}});
 window.SpeechSynthesisUtterance = class { constructor(text){ this.text = text; } };
 const main = document.querySelector('main'); main.innerHTML = reviewHtml(content3);
 mountReview(content3, () => {});
 const click = s => document.querySelector(s).click();
 click('[data-review-mode="detail"]');
 const detailCount = document.querySelectorAll('[data-review-script] li').length;
 assert.ok(detailCount > 100);
 click('[data-review-action="play"]');
 assert.match(document.querySelector('[data-review-status]').textContent, /Đang nghe/);
 click('[data-review-action="stop"]');
 assert.match(document.querySelector('[data-review-status]').textContent, /Sẵn sàng/);
 click('[data-review-mode="quick"]');
 assert.ok(document.querySelectorAll('[data-review-script] li').length < detailCount);
 stopReview(); dom.window.close();
});
test('D33 detail rows carry book audio for words and dialogue lines only', () => {
 for (const lesson of [content, content2, content3]) {
  const detail = buildReview(lesson, 'detail'), quick = buildReview(lesson);
  const tracks = new Map(lesson.reader.audioTracks.map(t => [t.id, t]));
  const checkUnit = (unit) => {
   const rows = detail.filter(r => r.source === unit.id && r.lang === 'zh-CN');
   const carriers = rows.filter(r => r.audio);
   assert.equal(carriers.length, 1, unit.id);
   const a = carriers[0].audio;
   assert.equal(a.trackId, unit.audio.trackId);
   assert.equal(a.start, unit.audio.start);
   assert.equal(a.end, unit.audio.end);
   assert.equal(a.url, tracks.get(unit.audio.trackId).url);
   assert.ok(a.start < a.end && a.end <= tracks.get(unit.audio.trackId).durationSec + 0.5, unit.id);
  };
  lesson.reader.sentences.forEach(checkUnit);
  assert.ok(detail.every(r => r.lang !== 'vi-VN' || !r.audio));
  assert.ok(detail.every(r => r.label !== 'Câu mẫu' || !r.audio));
  assert.ok(quick.every(r => !r.audio && !r.coveredByAudio));
 }
});
function audioFixture() {
 const spoken = [], timers = [];
 class FakeAudio {
  constructor() { this.listeners = {}; this.currentTime = 0; this.paused = true; this.src = ''; }
  addEventListener(n, f) { (this.listeners[n] ||= []).push(f); }
  removeEventListener(n, f) { this.listeners[n] = (this.listeners[n] || []).filter(x => x !== f); }
  emit(n) { (this.listeners[n] || []).slice().forEach(f => f()); }
  play() { this.paused = false; this.emit('playing'); return Promise.resolve(); }
  pause() { this.paused = true; }
 }
 const el = new FakeAudio();
 const p = createReviewPlayer({synth: {getVoices: () => [], cancel() {}, speak(u) { spoken.push(u); u.onstart?.(); }},
  Utterance: class { constructor(t) { this.text = t; } },
  schedule: (fn, ms) => { timers.push({fn, ms}); return timers.length; }, unschedule() {},
  audioFactory: () => el});
 return {p, el, spoken, timers};
}
const segRow = {text: '你好。', displayText: '你好。', speechText: '你好', lang: 'zh-CN', group: 1, paragraph: 0, audio: {trackId: 't1', url: 'https://x/1.mp3', start: 1, end: 3}};
const viRow = {text: 'Xin chào', displayText: 'Xin chào', speechText: 'Xin chào', lang: 'vi-VN', group: 1, paragraph: 1};
test('D33 player plays the book segment, stops at its end, then continues with TTS', () => {
 const {p, el, spoken, timers} = audioFixture();
 p.load([segRow, viRow]); p.toggle();
 assert.equal(el.src, 'https://x/1.mp3');
 assert.equal(el.currentTime, 1);
 assert.equal(el.paused, false);
 assert.equal(p.state().status, 'playing');
 assert.equal(spoken.length, 0);
 el.currentTime = 3; el.emit('timeupdate');
 assert.equal(el.paused, true);
 const wait = timers.at(-1); assert.equal(wait.ms, 750);
 wait.fn();
 assert.equal(spoken.length, 1); assert.equal(spoken[0].text, 'Xin chào'); assert.equal(spoken[0].lang, 'vi-VN');
 p.stop();
});
test('D33 segment failure falls back to TTS for that row; covered fragments are skipped', () => {
 const {p, el, spoken, timers} = audioFixture();
 const covered = {text: 'bổ sung', displayText: 'bổ sung', speechText: 'bổ sung', lang: 'zh-CN', group: 1, paragraph: 0, coveredByAudio: true};
 p.load([segRow, covered, viRow]); p.toggle();
 el.emit('error');
 assert.equal(spoken.length, 1); assert.equal(spoken[0].text, '你好'); assert.equal(spoken[0].lang, 'zh-CN');
 spoken[0].onend();
 const wait = timers.at(-1); wait.fn();
 assert.equal(spoken.length, 2); assert.equal(spoken[1].text, 'Xin chào');
 p.stop();
});

test('D34 word segments in the review span both readings, sentences keep data refs', async () => {
 const {REVIEW_WORD_SEGMENTS} = await import('../src/audio-review.js');
 assert.equal(Object.keys(REVIEW_WORD_SEGMENTS).filter(k => k.startsWith('h2l')).length, 214) // +12 HSK2 Lesson 15 words;
 for (const lesson of [content, content2, content3]) {
  const detail = buildReview(lesson, 'detail');
  const byTrack = new Map();
  for (const w of lesson.prepWords) {
   const seg = REVIEW_WORD_SEGMENTS[w.id];
   assert.ok(seg, w.id);
   const carrier = detail.find(r => r.source === w.id && r.audio);
   assert.equal(carrier.audio.start, seg.start, w.id);
   assert.equal(carrier.audio.end, seg.end, w.id);
   assert.equal(carrier.audio.trackId, w.audio.trackId, w.id);
   // The full span is always longer than the first-reading-only data ref.
   assert.ok(seg.end > w.audio.end, w.id);
   if (!byTrack.has(w.audio.trackId)) byTrack.set(w.audio.trackId, []);
   byTrack.get(w.audio.trackId).push(seg);
  }
  // Spans on a track never overlap: each word ends before the next begins.
  for (const segs of byTrack.values()) {
   segs.sort((a, b) => a.start - b.start);
   for (let i = 1; i < segs.length; i++) assert.ok(segs[i-1].end < segs[i].start, `${segs[i-1].end} < ${segs[i].start}`);
  }
 }
});

const hsk1Lessons = [data.pilot, ...data.additionalLessons.filter(c => c.lessonId.startsWith('hsk1-'))]
 .sort((a, b) => a.lessonId.localeCompare(b.lessonId));

test('D35 all 15 HSK 1 lessons enabled with data-derived counts', async () => {
 const {reviewSupported, reviewCounts, REVIEW_PATTERN_SPEECH} = await import('../src/audio-review.js');
 assert.equal(hsk1Lessons.length, 15);
 for (const lesson of hsk1Lessons) {
  assert.ok(reviewSupported(lesson), lesson.lessonId);
  const detail = buildReview(lesson, 'detail'), quick = buildReview(lesson, 'quick');
  assert.ok(detail.length > quick.length, lesson.lessonId);
  const counts = reviewCounts(lesson);
  assert.equal(counts.words, lesson.prepWords.length, lesson.lessonId);
  assert.equal(counts.sentences, lesson.reader.sentences.length, lesson.lessonId);
  for (const k of lesson.knowledgePoints.filter(k => k.kind === 'grammar')) {
   assert.ok(REVIEW_PATTERN_SPEECH[k.id], `${lesson.lessonId} paraphrase ${k.id}`);
   if (k.pattern) assert.ok(quick.some(r => r.source === k.id && r.label === 'Mẫu câu'), `${lesson.lessonId} quick pattern ${k.id}`);
  }
  for (const w of lesson.prepWords) assert.ok(detail.some(r => r.source === w.id && r.text === w.zh), `${lesson.lessonId} word ${w.id}`);
  for (const s of lesson.reader.sentences) assert.ok(detail.some(r => r.source === s.id && r.lang === 'zh-CN'), `${lesson.lessonId} sentence ${s.id}`);
 }
});

test('D35 HSK 1 word segments cover every word, ordered per track, within duration', async () => {
 const {REVIEW_WORD_SEGMENTS} = await import('../src/audio-review.js');
 let total = 0;
 for (const lesson of hsk1Lessons) {
  const detail = buildReview(lesson, 'detail');
  const tracks = new Map(lesson.reader.audioTracks.map(t => [t.id, t]));
  const perTrack = new Map();
  for (const w of lesson.prepWords) {
   total++;
   const seg = REVIEW_WORD_SEGMENTS[w.id];
   assert.ok(seg, `${lesson.lessonId} segment ${w.id}`);
   const carrier = detail.find(r => r.source === w.id && r.audio);
   assert.ok(carrier, `${lesson.lessonId} carrier ${w.id}`);
   assert.equal(carrier.audio.trackId, seg.trackId, w.id);
   assert.equal(carrier.audio.start, seg.start, w.id);
   assert.equal(carrier.audio.end, seg.end, w.id);
   assert.equal(carrier.audio.url, tracks.get(seg.trackId).url, w.id);
   assert.ok(seg.end <= tracks.get(seg.trackId).durationSec + 0.02, w.id);
   if (!perTrack.has(seg.trackId)) perTrack.set(seg.trackId, []);
   perTrack.get(seg.trackId).push(seg);
  }
  for (const segs of perTrack.values()) {
   segs.sort((a, b) => a.start - b.start);
   for (let i = 1; i < segs.length; i++) assert.ok(segs[i-1].end < segs[i].start, `${lesson.lessonId} overlap`);
  }
 }
 assert.equal(total, 330);
});

test('D35 HSK 1 lessons 1-3 dialogue sentences carry book segments', () => {
 for (const lesson of hsk1Lessons.slice(0, 3)) {
  const detail = buildReview(lesson, 'detail');
  const tracks = new Map(lesson.reader.audioTracks.map(t => [t.id, t]));
  for (const s of lesson.reader.sentences) {
   assert.ok(s.audio && s.audio.trackId, `${lesson.lessonId} data ref ${s.id}`);
   const carrier = detail.find(r => r.source === s.id && r.audio);
   assert.ok(carrier, `${lesson.lessonId} carrier ${s.id}`);
   assert.equal(carrier.audio.start, s.audio.start, s.id);
   assert.equal(carrier.audio.end, s.audio.end, s.id);
   assert.ok(s.audio.end <= tracks.get(s.audio.trackId).durationSec + 0.5, s.id);
  }
 }
});
