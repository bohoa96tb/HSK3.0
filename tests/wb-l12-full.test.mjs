import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const content = JSON.parse(readFileSync(new URL("../data/content.json", import.meta.url)));
const l12 = content.additionalLessons.find((c) => c.lessonId === "hsk2-l12");

test("wb l12 listening: answers, transcripts and timing windows", () => {
  const L = l12.wbListening;
  assert.equal(L.trackId, "trk-wb2-l12-1");
  const answers = {};
  const lines = {};
  const windows = {};
  for (const p of L.parts) for (const it of [p.example, ...p.items]) {
    answers[it.id] = it.answer;
    if (it.lines) lines[it.id] = it.lines.map((x) => x.zh);
    if (it.audio) windows[it.id] = [it.audio.start, it.audio.end];
  }
  assert.deepEqual(answers, {
    "wb2-l12-p1-ex": "A", "wb2-l12-p1-q1": "C", "wb2-l12-p1-q2": "A", "wb2-l12-p1-q3": "B",
    "wb2-l12-p2-ex": "D", "wb2-l12-p2-q4": "A", "wb2-l12-p2-q5": "C", "wb2-l12-p2-q6": "B",
    "wb2-l12-p3-ex": "A", "wb2-l12-p3-q7": "A", "wb2-l12-p3-q8": "C", "wb2-l12-p3-q9": "C", "wb2-l12-p3-q10": "C",
  });
  assert.deepEqual(windows, {
    "wb2-l12-p1-ex": [57.0, 61.9], "wb2-l12-p1-q1": [80.0, 86.0], "wb2-l12-p1-q2": [99.1, 107.0], "wb2-l12-p1-q3": [122.4, 129.4],
    "wb2-l12-p2-ex": [154.1, 161.1], "wb2-l12-p2-q4": [185.5, 195.2], "wb2-l12-p2-q5": [215.7, 230.6], "wb2-l12-p2-q6": [257.2, 267.9],
    "wb2-l12-p3-ex": [301.9, 313.2], "wb2-l12-p3-q7": [346.1, 362.2], "wb2-l12-p3-q8": [394.8, 412.1], "wb2-l12-p3-q9": [445.2, 469.4], "wb2-l12-p3-q10": [508.4, 535.9],
  });
  assert.deepEqual(lines["wb2-l12-p1-ex"], ["我每天坐公交车去上班。"]);
  assert.deepEqual(lines["wb2-l12-p1-q1"], ["弟弟从小就比哥哥跑得快。"]);
  assert.deepEqual(lines["wb2-l12-p1-q2"], ["大楼外面有一家咖啡店，我请你喝杯咖啡吧。"]);
  assert.deepEqual(lines["wb2-l12-p1-q3"], ["公司的事情不多，你可以休息一会儿。"]);
  assert.deepEqual(lines["wb2-l12-p2-ex"], ["你喜欢什么运动？", "我最喜欢踢足球。"]);
  assert.deepEqual(lines["wb2-l12-p2-q4"], ["还是家里好啊？", "是啊，家里的床比酒店的床舒服多了。"]);
  assert.deepEqual(lines["wb2-l12-p2-q5"], ["你等我一下，我开车送你去上班。", "这个时候路上车太多了，我还是坐地铁吧，坐三站就到了。"]);
  assert.deepEqual(lines["wb2-l12-p2-q6"], ["阴天了，就要下雨了。", "那我们别出去了，在家喝喝茶看看书吧。"]);
  assert.deepEqual(lines["wb2-l12-p3-ex"], ["给您笔，请在这儿写一下您的姓名。", "好的，是这儿吗？"]);
  assert.deepEqual(lines["wb2-l12-p3-q7"], ["大明，您也过来看电视吧？", "你们看吧，我觉得看书比看电视有意思得多。"]);
  assert.deepEqual(lines["wb2-l12-p3-q8"], ["你们商店的鸡蛋太贵了吧？", "这还贵呀，您去超市看看，那里的鸡蛋比我这儿贵多了。"]);
  assert.deepEqual(lines["wb2-l12-p3-q9"], ["今天是个大晴天，你要去打球吗？", "是啊，你也一起来吧。", "你们打球都比我打得好，我就不去了。", "没关系，走吧。"]);
  assert.deepEqual(lines["wb2-l12-p3-q10"], ["地铁站外面新开了一家奶茶店，今天下班我请你去那儿喝奶茶。", "明天再去吧，我今天事情太多了。", "有什么我可以帮你做的吗？", "你帮我给李先生送个东西吧。"]);
});

test("wb l12: all 30 items present, answers verified-editorial, every image file exists", () => {
  const listening = l12.wbListening.parts.flatMap((p) => p.items);
  const reading = l12.wbReading.parts.flatMap((p) => p.items);
  const writing = l12.wbWriting.parts.flatMap((p) => p.items);
  assert.equal(listening.length + reading.length + writing.length, 30);
  assert.equal(listening.length, 10);
  assert.equal(reading.length, 14);
  assert.equal(writing.length, 6);
  for (const sec of [l12.wbListening, l12.wbReading, l12.wbWriting]) {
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
  collect(l12.wbListening); collect(l12.wbReading); collect(l12.wbWriting); collect(l12.intro); collect(l12.prepWords); collect(l12.selfCheckTasks); collect(l12.exerciseSet);
  assert.equal(files.size, 29, `${files.size} assets referenced`);
  for (const f of files) assert.ok(existsSync(new URL("../" + f, import.meta.url)), f);
});

test("wb l12: neutral alt on every graded workbook picture option", () => {
  const picOpts = [];
  for (const p of l12.wbListening.parts) {
    if (p.pictureSet) picOpts.push(...p.pictureSet);
    for (const it of [p.example, ...p.items]) if (it.options) picOpts.push(...it.options.filter((o) => o.image));
  }
  for (const p of l12.wbReading.parts) if (p.pictureSet) picOpts.push(...p.pictureSet);
  assert.ok(picOpts.length >= 17, `${picOpts.length} graded picture options`);
  for (const o of picOpts) assert.equal(o.imageAltVi, `Tranh minh họa lựa chọn ${o.id}`, o.image);
  for (const it of l12.exerciseSet.items) for (const o of it.options) {
    if (o.image) assert.equal(o.imageAlt, `Tranh minh họa lựa chọn ${String.fromCharCode(64 + Number(o.id))}`, o.image);
  }
});

test("wb l12 reading & writing answers match printed workbook inventory", () => {
  const rdAnswers = Object.fromEntries(l12.wbReading.parts.flatMap((p) => [p.example, ...p.items]).map((i) => [i.id, i.answer]));
  assert.deepEqual(rdAnswers, {
    "wb2-l12-r1-ex": "D", "wb2-l12-r1-q11": "B", "wb2-l12-r1-q12": "C", "wb2-l12-r1-q13": "A",
    "wb2-l12-r2-ex": "E", "wb2-l12-r2-q14": "C", "wb2-l12-r2-q15": "D", "wb2-l12-r2-q16": "B", "wb2-l12-r2-q17": "A",
    "wb2-l12-r3-ex": "E", "wb2-l12-r3-q18": "B", "wb2-l12-r3-q19": "C", "wb2-l12-r3-q20": "A", "wb2-l12-r3-q21": "D",
    "wb2-l12-r4-ex": "B", "wb2-l12-r4-q22": "C", "wb2-l12-r4-q23": "A", "wb2-l12-r4-q24": "C",
  });
  const w1Answers = Object.fromEntries(l12.wbWriting.parts[0].items.map((i) => [i.id, i.answer]));
  assert.deepEqual(w1Answers, { "wb2-l12-w1-q25": "A", "wb2-l12-w1-q26": "C", "wb2-l12-w1-q27": "B" });
  const w2Answers = Object.fromEntries([l12.wbWriting.parts[1].example, ...l12.wbWriting.parts[1].items].map((i) => [i.id, i.answerZh]));
  assert.deepEqual(w2Answers, { "wb2-l12-w2-ex": "是", "wb2-l12-w2-q28": "从", "wb2-l12-w2-q29": "地", "wb2-l12-w2-q30": "好" });
});

test("app.js imports audio-review.js with the current contentVersion token", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const m = app.match(/audio-review\.js\?v=([0-9a-z-]+)/);
  assert.ok(m, "app.js must import audio-review.js with ?v=");
  assert.equal(m[1], content.contentVersion);
});
