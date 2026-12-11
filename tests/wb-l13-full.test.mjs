import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const content = JSON.parse(readFileSync(new URL("../data/content.json", import.meta.url)));
const l13 = content.additionalLessons.find((c) => c.lessonId === "hsk2-l13");

test("wb l13 listening: answers, transcripts and timing windows", () => {
  const L = l13.wbListening;
  assert.equal(L.trackId, "trk-wb2-l13-1");
  const answers = {};
  const lines = {};
  const windows = {};
  for (const p of L.parts) for (const it of [p.example, ...p.items]) {
    answers[it.id] = it.answer;
    if (it.lines) lines[it.id] = it.lines.map((x) => x.zh);
    if (it.audio) windows[it.id] = [it.audio.start, it.audio.end];
  }
  assert.deepEqual(answers, {
    "wb2-l13-p1-ex": "A", "wb2-l13-p1-q1": "A", "wb2-l13-p1-q2": "A", "wb2-l13-p1-q3": "B",
    "wb2-l13-p2-ex": "D", "wb2-l13-p2-q4": "A", "wb2-l13-p2-q5": "B", "wb2-l13-p2-q6": "C",
    "wb2-l13-p3-ex": "A", "wb2-l13-p3-q7": "B", "wb2-l13-p3-q8": "A", "wb2-l13-p3-q9": "B", "wb2-l13-p3-q10": "A",
  });
  assert.deepEqual(windows, {
    "wb2-l13-p1-ex": [57.5, 62.0], "wb2-l13-p1-q1": [81.5, 85.6], "wb2-l13-p1-q2": [99.5, 107.7], "wb2-l13-p1-q3": [126.1, 133.1],
    "wb2-l13-p2-ex": [161.0, 167.5], "wb2-l13-p2-q4": [192.8, 201.2], "wb2-l13-p2-q5": [223.0, 232.8], "wb2-l13-p2-q6": [256.1, 265.1],
    "wb2-l13-p3-ex": [297.4, 310.1], "wb2-l13-p3-q7": [343.7, 364.4], "wb2-l13-p3-q8": [401.3, 416.3], "wb2-l13-p3-q9": [447.3, 475.1], "wb2-l13-p3-q10": [519.0, 542.2],
  });
  assert.deepEqual(lines["wb2-l13-p1-ex"], ["我每天坐公交车去上班。"]);
  assert.deepEqual(lines["wb2-l13-p1-q1"], ["我很喜欢朋友送给我的花。"]);
  assert.deepEqual(lines["wb2-l13-p1-q2"], ["虽然哥哥比弟弟大两岁，但是弟弟个子比哥哥高一些。"]);
  assert.deepEqual(lines["wb2-l13-p1-q3"], ["大楼里面就有洗手间，你去吧，我在这儿等你。"]);
  assert.deepEqual(lines["wb2-l13-p2-ex"], ["你喜欢什么运动？", "我最喜欢踢足球。"]);
  assert.deepEqual(lines["wb2-l13-p2-q4"], ["公交站比地铁站近一些。", "那我们就去坐公交车吧。"]);
  assert.deepEqual(lines["wb2-l13-p2-q5"], ["请问，这儿有洗手间吗？", "有，你从这儿往前走，前面就有一个。"]);
  assert.deepEqual(lines["wb2-l13-p2-q6"], ["老师，您看我画的画。", "画得很好，颜色很漂亮。"]);
  assert.deepEqual(lines["wb2-l13-p3-ex"], ["给您笔，请在这儿写一下您的姓名。", "好的，是这儿吗？"]);
  assert.deepEqual(lines["wb2-l13-p3-q7"], ["奶茶很好喝，你是在楼下商场里面那家奶茶店买的吗？", "是啊，它旁边还新开了一家水果店，吃完饭我们可以去看看。"]);
  assert.deepEqual(lines["wb2-l13-p3-q8"], ["桌子上面的花真漂亮，是男朋友送的吧？", "不是，是我们班的学生送的。"]);
  assert.deepEqual(lines["wb2-l13-p3-q9"], ["你今天还坐公交车去上班吗？", "今天有点晚了，还是打车吧。", "打车比坐公交车快一点儿，现在是上班时间，路上车多，出租车也开得很慢。", "那就坐地铁吧。"]);
  assert.deepEqual(lines["wb2-l13-p3-q10"], ["老师，您回国过新年吗？", "今年不回去了，我想去旅游。", "您想去哪儿玩？", "我上网看了看，这个时候去泰国很不错。"]);
});

test("wb l13: all 30 items present, answers verified-editorial, every image file exists", () => {
  const listening = l13.wbListening.parts.flatMap((p) => p.items);
  const reading = l13.wbReading.parts.flatMap((p) => p.items);
  const writing = l13.wbWriting.parts.flatMap((p) => p.items);
  assert.equal(listening.length + reading.length + writing.length, 30);
  assert.equal(listening.length, 10);
  assert.equal(reading.length, 14);
  assert.equal(writing.length, 6);
  for (const sec of [l13.wbListening, l13.wbReading, l13.wbWriting]) {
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
  collect(l13.wbListening); collect(l13.wbReading); collect(l13.wbWriting); collect(l13.intro); collect(l13.prepWords); collect(l13.selfCheckTasks); collect(l13.exerciseSet);
  assert.equal(files.size, 31, `${files.size} assets referenced`);
  for (const f of files) assert.ok(existsSync(new URL("../" + f, import.meta.url)), f);
});

test("wb l13: neutral alt on every graded workbook picture option", () => {
  const picOpts = [];
  for (const p of l13.wbListening.parts) {
    if (p.pictureSet) picOpts.push(...p.pictureSet);
    for (const it of [p.example, ...p.items]) if (it.options) picOpts.push(...it.options.filter((o) => o.image));
  }
  for (const p of l13.wbReading.parts) if (p.pictureSet) picOpts.push(...p.pictureSet);
  assert.ok(picOpts.length >= 17, `${picOpts.length} graded picture options`);
  for (const o of picOpts) assert.equal(o.imageAltVi, `Tranh minh họa lựa chọn ${o.id}`, o.image);
  for (const it of l13.exerciseSet.items) for (const o of it.options) {
    if (o.image) assert.equal(o.imageAlt, `Tranh minh họa lựa chọn ${String.fromCharCode(64 + Number(o.id))}`, o.image);
  }
});

test("wb l13 reading & writing answers match printed workbook inventory", () => {
  const rdAnswers = Object.fromEntries(l13.wbReading.parts.flatMap((p) => [p.example, ...p.items]).map((i) => [i.id, i.answer]));
  assert.deepEqual(rdAnswers, {
    "wb2-l13-r1-ex": "D", "wb2-l13-r1-q11": "C", "wb2-l13-r1-q12": "A", "wb2-l13-r1-q13": "B",
    "wb2-l13-r2-ex": "E", "wb2-l13-r2-q14": "B", "wb2-l13-r2-q15": "C", "wb2-l13-r2-q16": "A", "wb2-l13-r2-q17": "D",
    "wb2-l13-r3-ex": "E", "wb2-l13-r3-q18": "D", "wb2-l13-r3-q19": "B", "wb2-l13-r3-q20": "C", "wb2-l13-r3-q21": "A",
    "wb2-l13-r4-ex": "B", "wb2-l13-r4-q22": "C", "wb2-l13-r4-q23": "B", "wb2-l13-r4-q24": "C",
  });
  const w1Answers = Object.fromEntries(l13.wbWriting.parts[0].items.map((i) => [i.id, i.answer]));
  assert.deepEqual(w1Answers, { "wb2-l13-w1-q25": "C", "wb2-l13-w1-q26": "B", "wb2-l13-w1-q27": "A" });
  const w2Answers = Object.fromEntries([l13.wbWriting.parts[1].example, ...l13.wbWriting.parts[1].items].map((i) => [i.id, i.answerZh]));
  assert.deepEqual(w2Answers, { "wb2-l13-w2-ex": "是", "wb2-l13-w2-q28": "希", "wb2-l13-w2-q29": "年", "wb2-l13-w2-q30": "可" });
});

test("app.js imports audio-review.js with the current contentVersion token", () => {
  const app = readFileSync(new URL("../src/app.js", import.meta.url), "utf8");
  const m = app.match(/audio-review\.js\?v=([0-9a-z-]+)/);
  assert.ok(m, "app.js must import audio-review.js with ?v=");
  assert.equal(m[1], content.contentVersion);
});
