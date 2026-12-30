#!/usr/bin/env node
// Command line interface for the rule-based prompt quality checker.
// Usage:
//   node cli.js "prompt text"
//   node cli.js --file examples/weak-prompt.txt
//   node cli.js --preset coding "Debug this function"

import { readFileSync } from "node:fs";
import { analyzePrompt, PRESETS } from "./src/analyzer.js";

function fail(message) {
  console.error(`Error: ${message}`);
  console.error('Usage: node cli.js [--preset general|writing|coding|analysis|translation] "prompt text"');
  console.error("       node cli.js --file examples/weak-prompt.txt");
  process.exit(1);
}

const args = process.argv.slice(2);
let preset = "general";
const presetIndex = args.indexOf("--preset");
if (presetIndex !== -1) {
  preset = args[presetIndex + 1];
  if (!preset || !Object.prototype.hasOwnProperty.call(PRESETS, preset)) {
    fail(`unknown preset "${preset ?? ""}". Choose general, writing, coding, analysis, or translation.`);
  }
  args.splice(presetIndex, 2);
}
let text = "";

if (args.length === 0) {
  fail("no prompt provided.");
} else if (args[0] === "--file") {
  if (!args[1]) fail("--file needs a file path.");
  try {
    text = readFileSync(args[1], "utf8");
  } catch (error) {
    fail(`could not read file "${args[1]}": ${error.message}`);
  }
} else if (args[0] === "--help" || args[0] === "-h") {
  console.log('Usage: node cli.js [--preset general|writing|coding|analysis|translation] "prompt text"');
  console.log("       node cli.js --file examples/weak-prompt.txt");
  process.exit(0);
} else {
  text = args.join(" ");
}

if (!text.trim()) {
  fail("the prompt is empty. Provide some prompt text to analyze.");
}

const result = analyzePrompt(text, { preset });

console.log("Prompt Quality Checker (rule-based, runs locally)");
console.log("==================================================");
console.log(`Score: ${result.score}/100 (grade ${result.grade}, preset: ${result.preset})`);
console.log(
  `Stats: ${result.stats.words} words, ${result.stats.chars} characters, ${result.stats.sentences} sentence(s)`,
);
console.log("");
console.log("Checks:");
for (const check of result.checks) {
  console.log(`  ${check.passed ? "[pass]" : "[fail]"} ${check.label}`);
  console.log(`         ${check.detail}`);
}
console.log("");
if (result.suggestions.length > 0) {
  console.log("Suggestions:");
  for (const suggestion of result.suggestions) {
    console.log(`  - ${suggestion}`);
  }
} else {
  console.log("Suggestions: none. This prompt passes every rule-based check.");
}
console.log("");
console.log("Improved prompt:");
console.log("----------------");
console.log(result.improvedPrompt);
