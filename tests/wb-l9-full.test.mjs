import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";

const content = JSON.parse(readFileSync(new URL("../data/content.json", import.meta.url)));
const l9 = content.additionalLessons.find((c) => c.lessonId === "hsk2-l09");

test("wb l9 listening: answers, transcripts and envelope-checked timing windows", () => {
  const L = l9.wbListening;
  assert.equal(L.trackId, "trk-wb2-l09-1");
  const answers = {};
  const lines = {};
  const windows = {};
  for (const p of L.parts) for (const it of [p.example, ...p.items]) {
    answers[it.id] = it.answer;
    if (it.lines) lines[it.id] = it.lines.map((x) => x.zh);
    if (it.audio) windows[it.id] = [it.audio.start, it.audio.end];
  }
  assert.deepEqual(answers, {
    "wb2-l9-p1-ex": "A", "wb2-l9-p1-q1": "B", "wb2-l9-p1-q2": "C", "wb2-l9-p1-q3": "B",
    "wb2-l9-p2-ex": "D", "wb2-l9-p2-q4": "C", "wb2-l9-p2-q5": "B", "wb2-l9-p2-q6": "A",
    "wb2-l9-p3-ex": "A", "wb2-l9-p3-q7": "A", "wb2-l9-p3-q8": "B", "wb2-l9-p3-q9": "C", "wb2-l9-p3-q10": "B",
  });
  assert.deepEqual(windows, {
    "wb2-l9-p1-ex": [57.2, 66.6], "wb2-l9-p1-q1": [81.0, 89.2], "wb2-l9-p1-q2": [98.4, 111.1], "wb2-l9-p1-q3": [120.3, 130.9],
    "wb2-l9-p2-ex": [151.3, 164.5], "wb2-l9-p2-q4": [183.5, 202.7], "wb2-l9-p2-q5": [216.5, 235.8], "wb2-l9-p2-q6": [249.4, 265.1],
    "wb2-l9-p3-ex": [289.0, 312.8], "wb2-l9-p3-q7": [334.5, 368.6], "wb2-l9-p3-q8": [385.4, 421.6], "wb2-l9-p3-q9": [438.2, 491.2], "wb2-l9-p3-q10": [508.3, 568.6],
  });
  assert.deepEqual(lines["wb2-l9-p1-ex"], ["我每天坐公交车去上班。"]);
  assert.deepEqual(lines["wb2-l9-p1-q1"], ["那个男孩的个子很高。"]);
  assert.deepEqual(lines["wb2-l9-p1-q2"], ["公司离家不远，我每天走路去上班。"]);
  assert.deepEqual(lines["wb2-l9-p1-q3"], ["黑色的裤子没有白色的好看。"]);
  assert.deepEqual(lines["wb2-l9-p2-ex"], ["你喜欢什么运动？", "我最喜欢踢足球。"]);
  assert.deepEqual(lines["wb2-l9-p2-q4"], ["我们洗几个苹果吃吧。", "好的，但这次买的没有上次的好吃。"]);
  assert.deepEqual(lines["wb2-l9-p2-q5"], ["你一回家，小猫就过来坐你旁边。", "是啊，因为它喜欢我。"]);
  assert.deepEqual(lines["wb2-l9-p2-q6"], ["你儿子都这么高了。", "是啊，现在我都没有他高。"]);
  assert.deepEqual(lines["wb2-l9-p3-ex"], ["给您笔，请在这儿写一下您的姓名。", "好的，是这儿吗？"]);
  assert.deepEqual(lines["wb2-l9-p3-q7"], ["商场离这儿不远，我们走路去吧。", "走十多分钟你就会累的，还是现在就打车吧。"]);
  assert.deepEqual(lines["wb2-l9-p3-q8"], ["安妮旁边那个男孩，是她男朋友吗？", "不是，是她同学。她男朋友没有那个男孩那么高。"]);
  assert.deepEqual(lines["wb2-l9-p3-q9"], ["请问，火车站离这儿远吗？", "不远，走二十多分钟就到了。", "你知道怎么坐车过去吗？", "你从我们店里出去，右边有个公交站，那里有很多车到火车站。"]);
  assert.deepEqual(lines["wb2-l9-p3-q10"], ["我记得你爱吃鱼，所以就点了一条鱼，你多吃点。", "我吃了，您也快吃吧。", "这家饭馆我们来过，菜做得不错。", "是，这个肉菜和饺子做得不错，鱼没有您做的好吃。"]);
});

test("wb l9: all 30 items present, answers verified-editorial, every image file exists", () => {
  const listening = l9.wbListening.parts.flatMap((p) => p.items);
  const reading = l9.wbReading.parts.flatMap((p) => p.items);
  const writing = l9.wbWriting.parts.flatMap((p) => p.items);
  assert.equal(listening.length + reading.length + writing.length, 30);
  for (const sec of [l9.wbListening, l9.wbReading, l9.wbWriting]) {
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
  collect(l9.wbListening); collect(l9.wbReading); collect(l9.wbWriting); collect(l9.intro); collect(l9.prepWords); collect(l9.selfCheckTasks); collect(l9.exerciseSet);
  assert.equal(files.size, 29, `${files.size} assets referenced`);
  for (const f of files) assert.ok(existsSync(new URL("../" + f, import.meta.url)), f);
});

test("wb l9: shared r1-basketball matches lesson 1 and p2-soccer matches lesson 8", () => {
  const sha = (p) => createHash("sha256").update(readFileSync(new URL("../" + p, import.meta.url))).digest("hex");
  assert.equal(sha("assets/hsk2-lesson-09/wb-p2-soccer.webp"), sha("assets/hsk2-lesson-08/wb-p2-soccer.webp"));
  assert.equal(sha("assets/hsk2-lesson-09/wb-r1-basketball.webp"), sha("assets/hsk2-lesson-01/wb-r1-basketball.webp"));
});

test("wb l9: neutral alt on every graded workbook picture option", () => {
  const picOpts = [];
  for (const p of l9.wbListening.parts) {
    if (p.pictureSet) picOpts.push(...p.pictureSet);
    for (const it of [p.example, ...p.items]) if (it.options) picOpts.push(...it.options.filter((o) => o.image));
  }
  for (const p of l9.wbReading.parts) if (p.pictureSet) picOpts.push(...p.pictureSet);
  assert.ok(picOpts.length >= 17, `${picOpts.length} graded picture options`);
  for (const o of picOpts) assert.equal(o.imageAltVi, `Tranh minh họa lựa chọn ${o.id}`, o.image);
});

test("wb l9 reading & writing answers match printed workbook inventory", () => {
  const rdAnswers = Object.fromEntries(l9.wbReading.parts.flatMap((p) => [p.example, ...p.items]).map((i) => [i.id, i.answer]));
  assert.deepEqual(rdAnswers, {
    "wb2-l9-r1-ex": "D", "wb2-l9-r1-q11": "C", "wb2-l9-r1-q12": "B", "wb2-l9-r1-q13": "A",
    "wb2-l9-r2-ex": "E", "wb2-l9-r2-q14": "D", "wb2-l9-r2-q15": "A", "wb2-l9-r2-q16": "B", "wb2-l9-r2-q17": "C",
    "wb2-l9-r3-ex": "E", "wb2-l9-r3-q18": "D", "wb2-l9-r3-q19": "C", "wb2-l9-r3-q20": "B", "wb2-l9-r3-q21": "A",
    "wb2-l9-r4-ex": "B", "wb2-l9-r4-q22": "C", "wb2-l9-r4-q23": "A", "wb2-l9-r4-q24": "C",
  });
  const w1Answers = Object.fromEntries(l9.wbWriting.parts[0].items.map((i) => [i.id, i.answer]));
  assert.deepEqual(w1Answers, { "wb2-l9-w1-q25": "A", "wb2-l9-w1-q26": "B", "wb2-l9-w1-q27": "C" });
  const w2Answers = Object.fromEntries([l9.wbWriting.parts[1].example, ...l9.wbWriting.parts[1].items].map((i) => [i.id, i.answerZh]));
  assert.deepEqual(w2Answers, { "wb2-l9-w2-ex": "是", "wb2-l9-w2-q28": "个", "wb2-l9-w2-q29": "坏", "wb2-l9-w2-q30": "周" });
});

test("app.js imports audio-review.js with the current contentVersion token", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const m = app.match(/audio-review\.js\?v=([0-9a-z-]+)/);
  assert.ok(m, "app.js must import audio-review.js with ?v=");
  assert.equal(m[1], content.contentVersion);
});
