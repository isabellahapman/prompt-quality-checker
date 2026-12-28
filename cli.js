#!/usr/bin/env node
// Command line interface for the rule-based prompt quality checker.
// Usage:
//   node cli.js "prompt text"
//   node cli.js --file examples/weak-prompt.txt

import { readFileSync } from "node:fs";
import { analyzePrompt } from "./src/analyzer.js";

function fail(message) {
  console.error(`Error: ${message}`);
  console.error('Usage: node cli.js "prompt text"');
  console.error("       node cli.js --file examples/weak-prompt.txt");
  process.exit(1);
}

const args = process.argv.slice(2);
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
  console.log('Usage: node cli.js "prompt text"');
  console.log("       node cli.js --file examples/weak-prompt.txt");
  process.exit(0);
} else {
  text = args.join(" ");
}

if (!text.trim()) {
  fail("the prompt is empty. Provide some prompt text to analyze.");
}

const result = analyzePrompt(text);

console.log("Prompt Quality Checker (rule-based, runs locally)");
console.log("==================================================");
console.log(`Score: ${result.score}/100 (grade ${result.grade})`);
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
