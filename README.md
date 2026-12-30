# Prompt Quality Checker

A small, honest tool that checks how clear and complete a prompt is before you send it to an AI assistant. Paste a prompt, get a score out of 100, a pass/fail checklist, concrete suggestions, and a structured improved version you can copy.

**Honest positioning:** this tool is **rule-based, not AI-powered**. It does not call any language model, does not use an API, and does not judge meaning. It applies transparent keyword and structure rules (listed below) and runs entirely locally, in your browser or in Node.js. Your prompt never leaves your device.

- Live demo: [Hugging Face Space](https://huggingface.co/spaces/isabellahapman/prompt-quality-checker)
- Source code: [GitHub repository](https://github.com/isabellahapman/prompt-quality-checker)

## Quick start

### Browser demo

Open `demo/index.html` in any modern browser, or use the live demo above. It is a single self-contained file with no external resources, so it also works offline. The page starts with a weak example prefilled; click **Load strong example** to see a prompt that passes every check, then edit the text and click **Analyze**. You can copy the improved prompt or download a Markdown report.

### Command line (Node.js 18 or newer, no dependencies)

```bash
node cli.js "Write something good about dogs."
node cli.js --file examples/weak-prompt.txt
node cli.js --file examples/strong-prompt.txt
node cli.js --preset coding "Debug this function and explain the fix."
```

Run the tests:

```bash
node --test
```

## Example

Input (`examples/weak-prompt.txt`):

```text
Write something good about dogs.
```

Actual output:

```text
Prompt Quality Checker (rule-based, runs locally)
==================================================
Score: 15/100 (grade F)
Stats: 5 words, 32 characters, 1 sentence(s)

Checks:
  [pass] Clear action verb / task
         Found the action verb "write".
  [fail] Enough context and length
         The prompt has only 5 words. Prompts under 25 words rarely include enough context.
  [fail] Target audience stated
         Checked for words that name who will read or use the result.
  [fail] Output format specified
         Checked for a requested structure such as bullet points, a table, headings, or steps.
  [fail] Constraints (length, tone, or style)
         Checked for length, tone, style, or include/avoid instructions.
  [fail] Example provided
         Checked for an example that shows the kind of result wanted.
  [fail] Specific details (numbers or named items)
         Checked for numbers or quoted, named details that make the request concrete.
  [fail] No vague filler words
         Found vague words: something, good. Replace them with concrete details.
```

The improved prompt keeps your original request as the task and adds clearly marked placeholder sections for the missing context, audience, constraints, output format, and example, without inventing any facts for you.

For comparison, `examples/strong-prompt.txt` scores **100/100 (grade A)** and passes all eight checks.

## Task presets (v0.2)

Pick a preset in the browser demo, or pass `--preset` on the command line:
`general`, `writing`, `coding`, `analysis`, or `translation`. A preset does
not change the score; it tailors the role and guidance lines in the improved
prompt (for example, the coding preset asks for assumptions, edge cases, and
a brief test, while the translation preset asks to preserve tone and
formatting). Unknown preset names fall back to `general`.

## How scoring works

Each check is a simple, readable rule in `src/analyzer.js`. The same rules run in the browser demo.

| Check | Points | Rule |
| --- | ---: | --- |
| Clear action verb / task | 15 | Contains a verb such as write, explain, summarize, or compare |
| Enough context and length | 20 | At least 25 words |
| Target audience stated | 10 | Names who will read or use the result |
| Output format specified | 15 | Mentions bullet points, a table, headings, steps, JSON, or similar |
| Constraints | 15 | Mentions length, tone, style, or include/avoid instructions |
| Example provided | 10 | Contains "example", "such as", "for instance", or similar |
| Specific details | 10 | Contains a number or a quoted, named item |
| No vague filler words | 5 | Avoids words such as "something", "good", or "interesting" |

Grades: A (90-100), B (75-89), C (60-74), D (40-59), F (below 40).

## Project layout

```text
src/analyzer.js          Rule-based analyzer (pure ES module, no dependencies)
cli.js                   Command line interface
demo/index.html          Standalone browser demo (also the Hugging Face Static Space page)
examples/                Weak and strong example prompts
test/analyzer.test.js    Tests using node:test and node:assert
space/README.md          Hugging Face Space card metadata
```

## Limitations

- Keyword rules can be fooled. A prompt can pass every check and still be a bad prompt, and a short, precise prompt can score low while being perfectly clear to a human.
- The rules are tuned for English prompts. Prompts in other languages will mostly fail the keyword checks.
- The improved prompt is a structured template with placeholders. It does not rewrite your meaning, and you still need to fill in the bracketed sections yourself.
- A high score does not guarantee a good answer from any particular AI assistant.

## License

MIT. See [LICENSE](LICENSE).
