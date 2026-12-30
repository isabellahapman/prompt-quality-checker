// Rule-based prompt quality checker.
// This module uses transparent keyword and structure rules only.
// It is not AI-powered, does not call any model, and runs entirely locally.

const ACTION_VERBS = [
  "write", "create", "explain", "summarize", "summarise", "analyze", "analyse",
  "draft", "generate", "translate", "list", "compare", "design", "plan",
  "review", "rewrite", "describe", "identify", "calculate", "convert",
  "extract", "classify", "recommend", "outline", "brainstorm", "edit",
  "proofread", "debug", "refactor", "teach", "evaluate", "rank", "check",
  "find", "give", "show", "tell", "make", "build", "prepare", "suggest",
];

const VAGUE_WORDS = [
  "something", "stuff", "thing", "things", "good", "nice", "interesting",
  "somehow", "whatever", "anything", "some", "various", "etc", "great",
  "amazing", "awesome", "cool",
];

function countWords(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

function countSentences(text) {
  const matches = text.trim().match(/[^.!?]+[.!?]+/g);
  if (matches) return matches.length;
  return text.trim() ? 1 : 0;
}

export const PRESETS = {
  general: {
    label: "General",
    role: "You are a helpful assistant.",
    guidance: "Follow the instructions below carefully and ask a clarifying question if key information is missing.",
  },
  writing: {
    label: "Writing",
    role: "You are a skilled writing assistant.",
    guidance: "Match the requested tone and length, use clear structure, and avoid filler.",
  },
  coding: {
    label: "Coding",
    role: "You are a careful software engineer.",
    guidance: "State assumptions, keep the solution minimal, handle edge cases, and include a brief test or usage example.",
  },
  analysis: {
    label: "Analysis",
    role: "You are a rigorous analyst.",
    guidance: "Separate facts from assumptions, show your reasoning steps, and flag uncertainty instead of guessing.",
  },
  translation: {
    label: "Translation",
    role: "You are a professional translator.",
    guidance: "Preserve meaning, tone, and formatting; keep names and numbers unchanged unless instructed otherwise.",
  },
};

function normalizePreset(name) {
  return Object.prototype.hasOwnProperty.call(PRESETS, name) ? name : "general";
}

function gradeFor(score) {
  if (score >= 90) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  if (score >= 40) return "D";
  return "F";
}

function buildImprovedPrompt(original, passed, presetName = "general") {
  const preset = PRESETS[normalizePreset(presetName)];
  const task = original.trim() || "[Describe the task you want completed.]";
  const context = passed.context
    ? "Use the context already provided in the task below."
    : "[Add background: what is this for, and what should the assistant know before starting?]";
  const audience = passed.audience
    ? "Keep the target audience already specified in the task below."
    : "[Who will read or use the result? For example: beginners, students, customers, or engineers.]";
  const constraints = passed.constraints
    ? "Keep the length, tone, and style constraints already specified in the task below."
    : "[Add constraints: desired length, tone, style, and anything to include or avoid.]";
  const format = passed.format
    ? "Keep the output format already specified in the task below."
    : "[Describe the output format: for example, headings with bullet points, a table, numbered steps, or JSON.]";
  const examples = passed.examples
    ? "Keep the example already provided in the task below."
    : "[Optional: add one short example of the kind of result you want.]";

  return [
    `Role: ${preset.role} ${preset.guidance}`,
    "",
    `Context: ${context}`,
    "",
    `Audience: ${audience}`,
    "",
    "Task:",
    task,
    "",
    `Constraints: ${constraints}`,
    "",
    `Output format: ${format}`,
    "",
    `Example: ${examples}`,
  ].join("\n");
}

/**
 * Analyze a prompt with transparent rules.
 *
 * @param {string} text - The prompt to check.
 * @param {object} [options] - Options; `options.preset` is one of general, writing, coding, analysis, translation.
 * @returns {{score:number, grade:string,
 *   checks:Array<{id:string,label:string,passed:boolean,detail:string}>,
 *   suggestions:string[], improvedPrompt:string,
 *   stats:{words:number,chars:number,sentences:number}}}
 */
export function analyzePrompt(text, options = {}) {
  const preset = normalizePreset(options && options.preset);
  const input = typeof text === "string" ? text : "";
  const trimmed = input.trim();
  const lower = trimmed.toLowerCase();
  const words = countWords(trimmed);
  const stats = {
    words,
    chars: trimmed.length,
    sentences: countSentences(trimmed),
  };

  if (!trimmed) {
    const ids = [
      ["action", "Clear action verb / task"],
      ["context", "Enough context and length"],
      ["audience", "Target audience stated"],
      ["format", "Output format specified"],
      ["constraints", "Constraints (length, tone, or style)"],
      ["examples", "Example provided"],
      ["specificity", "Specific details (numbers or named items)"],
      ["vague", "No vague filler words"],
    ];
    const passed = Object.fromEntries(ids.map(([id]) => [id, false]));
    return {
      score: 0,
      grade: gradeFor(0),
      checks: ids.map(([id, label]) => ({
        id,
        label,
        passed: false,
        detail: "No prompt text was provided.",
      })),
      suggestions: ["Write a prompt first, then run the checker again."],
      preset,
      improvedPrompt: buildImprovedPrompt("", passed, preset),
      stats,
    };
  }

  const foundVerb = ACTION_VERBS.find((verb) =>
    new RegExp(`\\b${verb}\\b`).test(lower),
  );
  const foundVague = VAGUE_WORDS.filter((word) =>
    new RegExp(`\\b${word}\\b`).test(lower),
  );

  const definitions = [
    {
      id: "action",
      label: "Clear action verb / task",
      points: 15,
      passed: Boolean(foundVerb),
      detail: foundVerb
        ? `Found the action verb "${foundVerb}".`
        : "No clear action verb found. Start with a verb such as write, explain, summarize, or compare.",
      suggestion:
        "Start with a clear action verb, such as \"Write\", \"Explain\", \"Summarize\", or \"Compare\".",
    },
    {
      id: "context",
      label: "Enough context and length",
      points: 20,
      passed: words >= 25,
      detail:
        words >= 25
          ? `The prompt has ${words} words, which usually gives enough room for context.`
          : `The prompt has only ${words} word${words === 1 ? "" : "s"}. Prompts under 25 words rarely include enough context.`,
      suggestion:
        "Add context: explain the goal, the background, and what a useful result looks like (aim for at least 25 words).",
    },
    {
      id: "audience",
      label: "Target audience stated",
      points: 10,
      passed:
        /\b(audience|readers?|beginners?|students?|customers?|engineers?|developers?|managers?|children|teachers?|owners?|users?|professionals?|experts?|non-experts?)\b/.test(
          lower,
        ) || /\bfor\s+(a|an|the|my)\b/.test(lower),
      detail:
        "Checked for words that name who will read or use the result.",
      suggestion:
        "Name the target audience, for example \"for beginners\", \"for students\", or \"for busy managers\".",
    },
    {
      id: "format",
      label: "Output format specified",
      points: 15,
      passed:
        /\b(bullet|bullets|table|list|paragraph|paragraphs|markdown|json|csv|headings?|steps?|sections?|format|outline|checklist|code block)\b/.test(
          lower,
        ),
      detail:
        "Checked for a requested structure such as bullet points, a table, headings, or steps.",
      suggestion:
        "Specify the output format, for example \"use headings and bullet points\", \"as a table\", or \"in numbered steps\".",
    },
    {
      id: "constraints",
      label: "Constraints (length, tone, or style)",
      points: 15,
      passed:
        /\b(words?|characters?|sentences?|paragraphs?|tone|style|formal|informal|friendly|warm|professional|concise|brief|detailed|avoid|must|include|at most|at least|under|within|limit|jargon|simple language|plain language)\b/.test(
          lower,
        ),
      detail:
        "Checked for length, tone, style, or include/avoid instructions.",
      suggestion:
        "Add constraints: a target length, a tone (for example friendly or formal), and anything to include or avoid.",
    },
    {
      id: "examples",
      label: "Example provided",
      points: 10,
      passed: /\b(example|e\.g\.|for instance|such as|sample)\b/.test(lower),
      detail: "Checked for an example that shows the kind of result wanted.",
      suggestion:
        "Add one short example, introduced with \"for example\" or \"such as\", to show what good output looks like.",
    },
    {
      id: "specificity",
      label: "Specific details (numbers or named items)",
      points: 10,
      passed: /\d/.test(trimmed) || /"[^"]+"/.test(trimmed),
      detail:
        "Checked for numbers or quoted, named details that make the request concrete.",
      suggestion:
        "Add specific details, such as a number, a date, a quantity, or a named item in quotes.",
    },
    {
      id: "vague",
      label: "No vague filler words",
      points: 5,
      passed: foundVague.length === 0,
      detail:
        foundVague.length === 0
          ? "No vague filler words found."
          : `Found vague word${foundVague.length === 1 ? "" : "s"}: ${foundVague.join(", ")}. Replace them with concrete details.`,
      suggestion:
        "Replace vague words such as \"something\", \"good\", or \"interesting\" with concrete details.",
    },
  ];

  const score = definitions.reduce(
    (total, check) => total + (check.passed ? check.points : 0),
    0,
  );
  const passed = Object.fromEntries(
    definitions.map((check) => [check.id, check.passed]),
  );

  return {
    score,
    grade: gradeFor(score),
    checks: definitions.map(({ id, label, passed: p, detail }) => ({
      id,
      label,
      passed: p,
      detail,
    })),
    suggestions: definitions
      .filter((check) => !check.passed)
      .map((check) => check.suggestion),
    preset,
    improvedPrompt: buildImprovedPrompt(trimmed, passed, preset),
    stats,
  };
}
