import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzePrompt, PRESETS } from "../src/analyzer.js";

const WEAK = "Write something good about dogs.";
const STRONG =
  "Write a 300-word friendly blog post for beginner dog owners explaining " +
  "how to teach a puppy 3 basic commands in 2 weeks. Use headings and a " +
  "bullet list, keep a warm tone, avoid jargon, and include one example " +
  "training session, such as a 10-minute morning practice.";

test("strong prompt scores higher than weak prompt", () => {
  const weak = analyzePrompt(WEAK);
  const strong = analyzePrompt(STRONG);
  assert.ok(
    strong.score > weak.score,
    `expected strong (${strong.score}) > weak (${weak.score})`,
  );
  assert.ok(strong.score >= 90, `strong score was ${strong.score}`);
  assert.ok(weak.score < 40, `weak score was ${weak.score}`);
});

test("empty input scores zero with all checks failed", () => {
  for (const input of ["", "   ", "\n\t"]) {
    const result = analyzePrompt(input);
    assert.equal(result.score, 0);
    assert.equal(result.grade, "F");
    assert.equal(result.stats.words, 0);
    assert.ok(result.checks.length >= 8);
    assert.ok(result.checks.every((check) => !check.passed));
    assert.ok(result.suggestions.length > 0);
  }
});

test("vague prompt is flagged for vague filler words", () => {
  const result = analyzePrompt("Tell me something interesting about stuff.");
  const vague = result.checks.find((check) => check.id === "vague");
  assert.ok(vague, "vague check exists");
  assert.equal(vague.passed, false);
  assert.match(vague.detail, /something/);
});

test("improved prompt contains the original text", () => {
  const original = "Explain photosynthesis to my class.";
  const result = analyzePrompt(original);
  assert.ok(result.improvedPrompt.includes(original));
  assert.match(result.improvedPrompt, /Context:/);
  assert.match(result.improvedPrompt, /Output format:/);
});

test("boundary: very short prompt fails context but still returns a result", () => {
  const result = analyzePrompt("Write haiku");
  assert.equal(result.stats.words, 2);
  const context = result.checks.find((check) => check.id === "context");
  assert.equal(context.passed, false);
  const action = result.checks.find((check) => check.id === "action");
  assert.equal(action.passed, true);
  assert.ok(result.score > 0 && result.score < 100);
});

test("stats count words, characters, and sentences", () => {
  const result = analyzePrompt("One two three. Four five!");
  assert.equal(result.stats.words, 5);
  assert.equal(result.stats.sentences, 2);
  assert.equal(result.stats.chars, "One two three. Four five!".length);
});

test("score is always within 0-100", () => {
  for (const input of [WEAK, STRONG, "x", "Write ".repeat(200)]) {
    const { score } = analyzePrompt(input);
    assert.ok(score >= 0 && score <= 100, `score ${score} out of range`);
  }
});

test("preset changes the improved prompt role and guidance", () => {
  const result = analyzePrompt("Debug this function.", { preset: "coding" });
  assert.equal(result.preset, "coding");
  assert.match(result.improvedPrompt, /software engineer/);
  assert.match(result.improvedPrompt, /edge cases/);
});

test("unknown preset falls back to general", () => {
  const result = analyzePrompt("Write a summary.", { preset: "nope" });
  assert.equal(result.preset, "general");
  assert.match(result.improvedPrompt, /helpful assistant/);
});

test("every preset is usable and keeps the score in range", () => {
  for (const name of Object.keys(PRESETS)) {
    const result = analyzePrompt(STRONG, { preset: name });
    assert.equal(result.preset, name);
    assert.ok(result.score >= 0 && result.score <= 100);
    assert.ok(result.improvedPrompt.includes(STRONG));
  }
});
