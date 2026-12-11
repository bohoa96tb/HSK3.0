import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const content = JSON.parse(readFileSync(new URL("../data/content.json", import.meta.url)));
const l11 = content.additionalLessons.find((c) => c.lessonId === "hsk2-l11");

test("wb l11 listening: answers, transcripts and envelope-checked timing windows", () => {
  const L = l11.wbListening;
  assert.equal(L.trackId, "trk-wb2-l11-1");
  const answers = {};
  const lines = {};
  const windows = {};
  for (const p of L.parts) for (const it of [p.example, ...p.items]) {
    answers[it.id] = it.answer;
    if (it.lines) lines[it.id] = it.lines.map((x) => x.zh);
    if (it.audio) windows[it.id] = [it.audio.start, it.audio.end];
  }
  assert.deepEqual(answers, {
    "wb2-l11-p1-ex": "A", "wb2-l11-p1-q1": "B", "wb2-l11-p1-q2": "B", "wb2-l11-p1-q3": "C",
    "wb2-l11-p2-ex": "D", "wb2-l11-p2-q4": "B", "wb2-l11-p2-q5": "C", "wb2-l11-p2-q6": "A",
    "wb2-l11-p3-ex": "A", "wb2-l11-p3-q7": "B", "wb2-l11-p3-q8": "A", "wb2-l11-p3-q9": "C", "wb2-l11-p3-q10": "A",
  });
  assert.deepEqual(windows, {
    "wb2-l11-p1-ex": [57.9, 61.8], "wb2-l11-p1-q1": [79.8, 85.8], "wb2-l11-p1-q2": [100.8, 106.3], "wb2-l11-p1-q3": [121.5, 129.0],
    "wb2-l11-p2-ex": [157.3, 163.9], "wb2-l11-p2-q4": [189.4, 198.5], "wb2-l11-p2-q5": [220.9, 228.0], "wb2-l11-p2-q6": [249.5, 260.3],
    "wb2-l11-p3-ex": [295.0, 307.1], "wb2-l11-p3-q7": [341.5, 353.0], "wb2-l11-p3-q8": [381.9, 394.7], "wb2-l11-p3-q9": [424.5, 445.8], "wb2-l11-p3-q10": [483.4, 517.2],
  });
  assert.deepEqual(lines["wb2-l11-p1-ex"], ["我每天坐公交车去上班。"]);
  assert.deepEqual(lines["wb2-l11-p1-q1"], ["从昨天开始，他的头就很疼。"]);
  assert.deepEqual(lines["wb2-l11-p1-q2"], ["因为下着大雪，所以他走得很慢。"]);
  assert.deepEqual(lines["wb2-l11-p1-q3"], ["跑步、游泳什么的我都喜欢，但我最喜欢踢球。"]);
  assert.deepEqual(lines["wb2-l11-p2-ex"], ["你喜欢什么运动？", "我最喜欢踢足球。"]);
  assert.deepEqual(lines["wb2-l11-p2-q4"], ["外边下着雨，你还去跑步吗？", "雨不大，可以去跑步。"]);
  assert.deepEqual(lines["wb2-l11-p2-q5"], ["我的药你看见了吗？", "在桌子上，你快去吃吧。"]);
  assert.deepEqual(lines["wb2-l11-p2-q6"], ["下课了，你别在这儿坐着，出去运动运动。", "老师，我不太舒服，想休息一下。"]);
  assert.deepEqual(lines["wb2-l11-p3-ex"], ["给您笔，请在这儿写一下您的姓名。", "好的，是这儿吗？"]);
  assert.deepEqual(lines["wb2-l11-p3-q7"], ["爸，您也过来看电视吧。", "你们看着，我去洗点儿水果。"]);
  assert.deepEqual(lines["wb2-l11-p3-q8"], ["天气不好，你慢点儿开。", "没问题。", "你身体不舒服，就好好休息吧。"]);
  assert.deepEqual(lines["wb2-l11-p3-q9"], ["医生，我这几天经常头疼。", "晚上睡觉睡得怎么样？", "睡得不好。", "我给你开点儿药，吃药后睡个好觉，头就不疼了。"]);
  assert.deepEqual(lines["wb2-l11-p3-q10"], ["陈雪，你好！我是李文的朋友，我叫李明。", "李明，你好！", "我已经到了，穿着红色的衣服，你一出来就能看见我。", "太好了，我穿着一条白色的裤子，现在往外走呢。", "我看见你了，你往前走吧。"]);
  // Q8/Q10 speakers + question settled by independent QA (pitch + ASR, QA_L11_REPORT H2/M1).
  const q8 = L.parts[2].items.find((i) => i.id === "wb2-l11-p3-q8");
  const q10 = L.parts[2].items.find((i) => i.id === "wb2-l11-p3-q10");
  assert.deepEqual(q8.lines.map((x) => x.speakerVi), ["Nam", "Nữ", "Nữ"]);
  assert.deepEqual(q10.lines.map((x) => x.speakerVi), ["Nam", "Nữ", "Nữ", "Nam", "Nữ"]);
  assert.equal(q10.questionZh, "李明穿着什么颜色的裤子？");
  assert.doesNotMatch(q8.explainVi + q10.explainVi, /CHƯA CHỐT/);
});

test("wb l11: all 30 items present, answers verified-editorial, every image file exists", () => {
  const listening = l11.wbListening.parts.flatMap((p) => p.items);
  const reading = l11.wbReading.parts.flatMap((p) => p.items);
  const writing = l11.wbWriting.parts.flatMap((p) => p.items);
  assert.equal(listening.length + reading.length + writing.length, 30);
  assert.equal(listening.length, 10);
  assert.equal(reading.length, 14);
  assert.equal(writing.length, 6);
  for (const sec of [l11.wbListening, l11.wbReading, l11.wbWriting]) {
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
  collect(l11.wbListening); collect(l11.wbReading); collect(l11.wbWriting); collect(l11.intro); collect(l11.prepWords); collect(l11.selfCheckTasks); collect(l11.exerciseSet);
  assert.equal(files.size, 29, `${files.size} assets referenced`);
  for (const f of files) assert.ok(existsSync(new URL("../" + f, import.meta.url)), f);
});

test("wb l11: neutral alt on every graded workbook picture option", () => {
  const picOpts = [];
  for (const p of l11.wbListening.parts) {
    if (p.pictureSet) picOpts.push(...p.pictureSet);
    for (const it of [p.example, ...p.items]) if (it.options) picOpts.push(...it.options.filter((o) => o.image));
  }
  for (const p of l11.wbReading.parts) if (p.pictureSet) picOpts.push(...p.pictureSet);
  assert.ok(picOpts.length >= 17, `${picOpts.length} graded picture options`);
  for (const o of picOpts) assert.equal(o.imageAltVi, `Tranh minh họa lựa chọn ${o.id}`, o.image);
  // warm-up graded picture options in the main exercise set are neutral too
  for (const it of l11.exerciseSet.items) for (const o of it.options) {
    if (o.image) assert.equal(o.imageAlt, `Tranh minh họa lựa chọn ${String.fromCharCode(64 + Number(o.id))}`, o.image);
  }
});

test("wb l11 reading & writing answers match printed workbook inventory", () => {
  const rdAnswers = Object.fromEntries(l11.wbReading.parts.flatMap((p) => [p.example, ...p.items]).map((i) => [i.id, i.answer]));
  assert.deepEqual(rdAnswers, {
    "wb2-l11-r1-ex": "D", "wb2-l11-r1-q11": "C", "wb2-l11-r1-q12": "A", "wb2-l11-r1-q13": "B",
    "wb2-l11-r2-ex": "E", "wb2-l11-r2-q14": "D", "wb2-l11-r2-q15": "C", "wb2-l11-r2-q16": "B", "wb2-l11-r2-q17": "A",
    "wb2-l11-r3-ex": "E", "wb2-l11-r3-q18": "A", "wb2-l11-r3-q19": "B", "wb2-l11-r3-q20": "D", "wb2-l11-r3-q21": "C",
    "wb2-l11-r4-ex": "B", "wb2-l11-r4-q22": "C", "wb2-l11-r4-q23": "C", "wb2-l11-r4-q24": "A",
  });
  const w1Answers = Object.fromEntries(l11.wbWriting.parts[0].items.map((i) => [i.id, i.answer]));
  assert.deepEqual(w1Answers, { "wb2-l11-w1-q25": "C", "wb2-l11-w1-q26": "A", "wb2-l11-w1-q27": "B" });
  const w2Answers = Object.fromEntries([l11.wbWriting.parts[1].example, ...l11.wbWriting.parts[1].items].map((i) => [i.id, i.answerZh]));
  assert.deepEqual(w2Answers, { "wb2-l11-w2-ex": "是", "wb2-l11-w2-q28": "进", "wb2-l11-w2-q29": "时", "wb2-l11-w2-q30": "慢" });
});

test("app.js imports audio-review.js with the current contentVersion token", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const m = app.match(/audio-review\.js\?v=([0-9a-z-]+)/);
  assert.ok(m, "app.js must import audio-review.js with ?v=");
  assert.equal(m[1], content.contentVersion);
});
