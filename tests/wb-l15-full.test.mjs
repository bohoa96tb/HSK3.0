import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const content = JSON.parse(readFileSync(new URL("../data/content.json", import.meta.url)));
const l15 = content.additionalLessons.find((c) => c.lessonId === "hsk2-l15");

test("wb l15 listening: answers, transcripts and timing windows", () => {
  const L = l15.wbListening;
  assert.equal(L.trackId, "trk-wb2-l15-1");
  const answers = {};
  const lines = {};
  const windows = {};
  for (const p of L.parts) for (const it of [p.example, ...p.items]) {
    answers[it.id] = it.answer;
    if (it.lines) lines[it.id] = it.lines.map((x) => x.zh);
    if (it.audio) windows[it.id] = [it.audio.start, it.audio.end];
  }
  assert.deepEqual(answers, {
    "wb2-l15-p1-ex": "A", "wb2-l15-p1-q1": "C", "wb2-l15-p1-q2": "A", "wb2-l15-p1-q3": "C",
    "wb2-l15-p2-ex": "D", "wb2-l15-p2-q4": "C", "wb2-l15-p2-q5": "A", "wb2-l15-p2-q6": "B",
    "wb2-l15-p3-ex": "A", "wb2-l15-p3-q7": "C", "wb2-l15-p3-q8": "B", "wb2-l15-p3-q9": "C", "wb2-l15-p3-q10": "C",
  });
  assert.deepEqual(windows, {
    "wb2-l15-p1-ex": [57.3, 62.2], "wb2-l15-p1-q1": [80.3, 86.7], "wb2-l15-p1-q2": [100.1, 105.8], "wb2-l15-p1-q3": [115.6, 127.5],
    "wb2-l15-p2-ex": [156.2, 162.1], "wb2-l15-p2-q4": [186.7, 196.9], "wb2-l15-p2-q5": [218.9, 229.9], "wb2-l15-p2-q6": [252.6, 262.1],
    "wb2-l15-p3-ex": [294.6, 306.2], "wb2-l15-p3-q7": [338.8, 355.0], "wb2-l15-p3-q8": [386.1, 405.6], "wb2-l15-p3-q9": [439.8, 458.8], "wb2-l15-p3-q10": [492.7, 520.1],
  });
  assert.deepEqual(lines["wb2-l15-p1-ex"], ["我每天坐公交车去上班。"]);
  assert.deepEqual(lines["wb2-l15-p1-q1"], ["你看，那里有一只小鸟。"]);
  assert.deepEqual(lines["wb2-l15-p1-q2"], ["请大家在本子上写好姓名。"]);
  assert.deepEqual(lines["wb2-l15-p1-q3"], ["到了机场，他看时间还早，就在咖啡店里坐着。"]);
  assert.deepEqual(lines["wb2-l15-p2-ex"], ["你喜欢什么运动？", "我最喜欢踢足球。"]);
  assert.deepEqual(lines["wb2-l15-p2-q4"], ["你这么早出门，要去做什么？", "我跟朋友一起去打篮球。"]);
  assert.deepEqual(lines["wb2-l15-p2-q5"], ["你飞中国的机票有五千块吗？", "没有，我买得早，所以便宜一点儿。"]);
  assert.deepEqual(lines["wb2-l15-p2-q6"], ["你去过北京大学吗？", "去过一次，是跟朋友一起去的。"]);
  assert.deepEqual(lines["wb2-l15-p3-ex"], ["给您笔，请在这儿写一下您的姓名。", "好的，是这儿吗？"]);
  assert.deepEqual(lines["wb2-l15-p3-q7"], ["你去买门票吧，我去门口等你。", "你别去了，我买门票开车一起进去吧。"]);
  assert.deepEqual(lines["wb2-l15-p3-q8"], ["儿子就要上高中了，开学前我们送给他一块手表吧。", "他想要一个五千多的手机，我还没想好要不要买这么贵的。"]);
  assert.deepEqual(lines["wb2-l15-p3-q9"], ["考试后你去哪儿玩？", "我要出国旅游。", "跟爸妈去还是跟朋友去？", "我跟高中同学一起去。"]);
  assert.deepEqual(lines["wb2-l15-p3-q10"], ["公司让我明天去上海。", "怎么还是你？你这个月都去五次了。小王的儿子要考大学，小李的女儿生病了，小刘的妻子……", "别说了，你还是去吧。"]);
});

test("wb l15: all 30 items present, answers verified-editorial, every image file exists", () => {
  const listening = l15.wbListening.parts.flatMap((p) => p.items);
  const reading = l15.wbReading.parts.flatMap((p) => p.items);
  const writing = l15.wbWriting.parts.flatMap((p) => p.items);
  assert.equal(listening.length + reading.length + writing.length, 30);
  assert.equal(listening.length, 10);
  assert.equal(reading.length, 14);
  assert.equal(writing.length, 6);
  for (const sec of [l15.wbListening, l15.wbReading, l15.wbWriting]) {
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
  collect(l15.wbListening); collect(l15.wbReading); collect(l15.wbWriting); collect(l15.intro); collect(l15.prepWords); collect(l15.selfCheckTasks); collect(l15.exerciseSet);
  assert.equal(files.size, 29, `${files.size} assets referenced`);
  for (const f of files) assert.ok(existsSync(new URL("../" + f, import.meta.url)), f);
});

test("wb l15: neutral alt on every graded workbook picture option", () => {
  const picOpts = [];
  for (const p of l15.wbListening.parts) {
    if (p.pictureSet) picOpts.push(...p.pictureSet);
    for (const it of [p.example, ...p.items]) if (it.options) picOpts.push(...it.options.filter((o) => o.image));
  }
  for (const p of l15.wbReading.parts) if (p.pictureSet) picOpts.push(...p.pictureSet);
  assert.ok(picOpts.length >= 17, `${picOpts.length} graded picture options`);
  for (const o of picOpts) assert.equal(o.imageAltVi, `Tranh minh họa lựa chọn ${o.id}`, o.image);
  for (const it of l15.exerciseSet.items) for (const o of it.options) {
    if (o.image) assert.equal(o.imageAlt, `Tranh minh họa lựa chọn ${String.fromCharCode(64 + Number(o.id))}`, o.image);
  }
});

test("wb l15 reading & writing answers match printed workbook inventory", () => {
  const rdAnswers = Object.fromEntries(l15.wbReading.parts.flatMap((p) => [p.example, ...p.items]).map((i) => [i.id, i.answer]));
  assert.deepEqual(rdAnswers, {
    "wb2-l15-r1-ex": "D", "wb2-l15-r1-q11": "B", "wb2-l15-r1-q12": "A", "wb2-l15-r1-q13": "C",
    "wb2-l15-r2-ex": "E", "wb2-l15-r2-q14": "A", "wb2-l15-r2-q15": "D", "wb2-l15-r2-q16": "C", "wb2-l15-r2-q17": "B",
    "wb2-l15-r3-ex": "E", "wb2-l15-r3-q18": "D", "wb2-l15-r3-q19": "A", "wb2-l15-r3-q20": "B", "wb2-l15-r3-q21": "C",
    "wb2-l15-r4-ex": "B", "wb2-l15-r4-q22": "C", "wb2-l15-r4-q23": "B", "wb2-l15-r4-q24": "C",
  });
  const w1Answers = Object.fromEntries(l15.wbWriting.parts[0].items.map((i) => [i.id, i.answer]));
  assert.deepEqual(w1Answers, { "wb2-l15-w1-q25": "C", "wb2-l15-w1-q26": "A", "wb2-l15-w1-q27": "B" });
  const w2Answers = Object.fromEntries([l15.wbWriting.parts[1].example, ...l15.wbWriting.parts[1].items].map((i) => [i.id, i.answerZh]));
  assert.deepEqual(w2Answers, { "wb2-l15-w2-ex": "是", "wb2-l15-w2-q28": "中", "wb2-l15-w2-q29": "路", "wb2-l15-w2-q30": "国" });
});

test("app.js imports audio-review.js with the current contentVersion token", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const m = app.match(/audio-review\.js\?v=([0-9a-z-]+)/);
  assert.ok(m, "app.js must import audio-review.js with ?v=");
  assert.equal(m[1], content.contentVersion);
});
