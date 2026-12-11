import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const content = JSON.parse(readFileSync(new URL("../data/content.json", import.meta.url)));
const l14 = content.additionalLessons.find((c) => c.lessonId === "hsk2-l14");

test("wb l14 listening: answers, transcripts and timing windows", () => {
  const L = l14.wbListening;
  assert.equal(L.trackId, "trk-wb2-l14-1");
  const answers = {};
  const lines = {};
  const windows = {};
  for (const p of L.parts) for (const it of [p.example, ...p.items]) {
    answers[it.id] = it.answer;
    if (it.lines) lines[it.id] = it.lines.map((x) => x.zh);
    if (it.audio) windows[it.id] = [it.audio.start, it.audio.end];
  }
  assert.deepEqual(answers, {
    "wb2-l14-p1-ex": "A", "wb2-l14-p1-q1": "B", "wb2-l14-p1-q2": "C", "wb2-l14-p1-q3": "B",
    "wb2-l14-p2-ex": "D", "wb2-l14-p2-q4": "B", "wb2-l14-p2-q5": "C", "wb2-l14-p2-q6": "A",
    "wb2-l14-p3-ex": "A", "wb2-l14-p3-q7": "C", "wb2-l14-p3-q8": "B", "wb2-l14-p3-q9": "A", "wb2-l14-p3-q10": "B",
  });
  assert.deepEqual(windows, {
    "wb2-l14-p1-ex": [57.5, 62.3], "wb2-l14-p1-q1": [81.4, 86.1], "wb2-l14-p1-q2": [99.7, 105.3], "wb2-l14-p1-q3": [120.2, 128.1],
    "wb2-l14-p2-ex": [155.8, 162.5], "wb2-l14-p2-q4": [187.8, 195.6], "wb2-l14-p2-q5": [217.0, 225.0], "wb2-l14-p2-q6": [247.2, 254.3],
    "wb2-l14-p3-ex": [285.9, 297.6], "wb2-l14-p3-q7": [331.0, 345.0], "wb2-l14-p3-q8": [375.2, 393.1], "wb2-l14-p3-q9": [428.2, 451.5], "wb2-l14-p3-q10": [492.2, 521.3],
  });
  assert.deepEqual(lines["wb2-l14-p1-ex"], ["我每天坐公交车去上班。"]);
  assert.deepEqual(lines["wb2-l14-p1-q1"], ["几个小孩跑出教室来了。"]);
  assert.deepEqual(lines["wb2-l14-p1-q2"], ["你站好，我看看你现在比我高了吗？"]);
  assert.deepEqual(lines["wb2-l14-p1-q3"], ["就要过年了，他们从商场买回好多吃的、喝的。"]);
  assert.deepEqual(lines["wb2-l14-p2-ex"], ["你喜欢什么运动？", "我最喜欢踢足球。"]);
  assert.deepEqual(lines["wb2-l14-p2-q4"], ["教室门口站着一个人。", "走，我们过去看看是谁。"]);
  assert.deepEqual(lines["wb2-l14-p2-q5"], ["妈妈，你跳舞跳得真好。", "你想学吗？我可以教你。"]);
  assert.deepEqual(lines["wb2-l14-p2-q6"], ["这个红色的包还不错。", "我觉得那个黑色的更好看。"]);
  assert.deepEqual(lines["wb2-l14-p3-ex"], ["给您笔，请在这儿写一下您的姓名。", "好的，是这儿吗？"]);
  assert.deepEqual(lines["wb2-l14-p3-q7"], ["男生都没在教室，他们去哪儿了？", "他们一下课就跑出去打球了。"]);
  assert.deepEqual(lines["wb2-l14-p3-q8"], ["你觉得这儿有北京那么冷吗？", "没有，但是北京房子里面不冷，这儿里面外面都冷。"]);
  assert.deepEqual(lines["wb2-l14-p3-q9"], ["爸，您帮我看看眼睛，我眼睛不舒服。", "你的眼睛很红，是不是昨天晚上没睡好？", "我昨天很早就睡了，睡得很好。", "那去医院看看吧。"]);
  assert.deepEqual(lines["wb2-l14-p3-q10"], ["妈，我今年过年不回上海了，我和朋友想去西安玩。", "西安比上海冷，你记得多穿点儿衣服。", "好的，你们想不想来西安过年？", "不去了，你不回来，我和你爸想去国外旅游。"]);
});

test("wb l14: all 30 items present, answers verified-editorial, every image file exists", () => {
  const listening = l14.wbListening.parts.flatMap((p) => p.items);
  const reading = l14.wbReading.parts.flatMap((p) => p.items);
  const writing = l14.wbWriting.parts.flatMap((p) => p.items);
  assert.equal(listening.length + reading.length + writing.length, 30);
  assert.equal(listening.length, 10);
  assert.equal(reading.length, 14);
  assert.equal(writing.length, 6);
  for (const sec of [l14.wbListening, l14.wbReading, l14.wbWriting]) {
    assert.equal(sec.answerStatus, "verified-editorial");
    assert.ok(sec.answerNoteVi.includes("không phải đáp án chính thức"), sec.titleZh);
    assert.ok(sec.bookPagesVi && sec.bookPagesVi.includes("trang in"), sec.titleZh);
  }
  const files = new Set();
  const collect = (v) => {
    if (typeof v === "string" && v.startsWith("assets/")) files.add(v);
    else if (Array.isArray(v)) v.forEach(collect);
    else if (v && typeof v === "object") Object.values(v).forEach(collect);
  };
  collect(l14.wbListening); collect(l14.wbReading); collect(l14.wbWriting); collect(l14.intro); collect(l14.prepWords); collect(l14.selfCheckTasks); collect(l14.exerciseSet);
  assert.equal(files.size, 33, `${files.size} assets referenced`);
  for (const f of files) assert.ok(existsSync(new URL("../" + f, import.meta.url)), f);
});

test("wb l14: neutral alt on every graded workbook picture option", () => {
  const picOpts = [];
  for (const p of l14.wbListening.parts) {
    if (p.pictureSet) picOpts.push(...p.pictureSet);
    for (const it of [p.example, ...p.items]) if (it.options) picOpts.push(...it.options.filter((o) => o.image));
  }
  for (const p of l14.wbReading.parts) if (p.pictureSet) picOpts.push(...p.pictureSet);
  assert.ok(picOpts.length >= 17, `${picOpts.length} graded picture options`);
  for (const o of picOpts) assert.equal(o.imageAltVi, `Tranh minh họa lựa chọn ${o.id}`, o.image);
  for (const it of l14.exerciseSet.items) for (const o of it.options) {
    if (o.image) assert.equal(o.imageAlt, `Tranh minh họa lựa chọn ${String.fromCharCode(64 + Number(o.id))}`, o.image);
  }
});

test("wb l14 reading & writing answers match printed workbook inventory", () => {
  const rdAnswers = Object.fromEntries(l14.wbReading.parts.flatMap((p) => [p.example, ...p.items]).map((i) => [i.id, i.answer]));
  assert.deepEqual(rdAnswers, {
    "wb2-l14-r1-ex": "D", "wb2-l14-r1-q11": "C", "wb2-l14-r1-q12": "B", "wb2-l14-r1-q13": "A",
    "wb2-l14-r2-ex": "E", "wb2-l14-r2-q14": "B", "wb2-l14-r2-q15": "C", "wb2-l14-r2-q16": "A", "wb2-l14-r2-q17": "D",
    "wb2-l14-r3-ex": "E", "wb2-l14-r3-q18": "A", "wb2-l14-r3-q19": "C", "wb2-l14-r3-q20": "B", "wb2-l14-r3-q21": "D",
    "wb2-l14-r4-ex": "B", "wb2-l14-r4-q22": "B", "wb2-l14-r4-q23": "B", "wb2-l14-r4-q24": "C",
  });
  const w1Answers = Object.fromEntries(l14.wbWriting.parts[0].items.map((i) => [i.id, i.answer]));
  assert.deepEqual(w1Answers, { "wb2-l14-w1-q25": "B", "wb2-l14-w1-q26": "A", "wb2-l14-w1-q27": "C" });
  const w2Answers = Object.fromEntries([l14.wbWriting.parts[1].example, ...l14.wbWriting.parts[1].items].map((i) => [i.id, i.answerZh]));
  assert.deepEqual(w2Answers, { "wb2-l14-w2-ex": "是", "wb2-l14-w2-q28": "姓", "wb2-l14-w2-q29": "女", "wb2-l14-w2-q30": "没" });
});

test("app.js imports audio-review.js with the current contentVersion token", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const m = app.match(/audio-review\.js\?v=([0-9a-z-]+)/);
  assert.ok(m, "app.js must import audio-review.js with ?v=");
  assert.equal(m[1], content.contentVersion);
});
