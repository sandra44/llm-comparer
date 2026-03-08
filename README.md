# llm-compare

A Node.js CLI tool that sends the same prompt to multiple LLM models running locally via [Ollama](https://ollama.com) and compares their responses side by side — including speed, token counts, and throughput.

## Prerequisites

1. **Install Ollama** from [ollama.com](https://ollama.com)
2. **Start Ollama**:
   ```bash
   ollama serve
   ```
3. **Pull the models you want to compare**:
   ```bash
   ollama pull <model-name>
   ```
   You can browse available models at [ollama.com/library](https://ollama.com/library). Some popular choices:
   ```bash
   ollama pull mistral:latest
   ollama pull gemma3:latest
   ollama pull llama3.2:latest
   ollama pull phi4-mini:latest
   ollama pull qwen2.5:latest
   ```
4. **Verify** your models are ready:
   ```bash
   ollama list
   ```

## Installation

```bash
cd llm-compare
npm install
```

### Global install (optional)

```bash
npm link
```

This lets you run `llm-compare` from anywhere instead of `node index.js`.

## Usage

### Basic prompt

```bash
node index.js "explain recursion"
```

### Attach a file

Supports `.txt`, `.md`, `.pdf`, `.docx`, `.csv`, and most code files (`.js`, `.ts`, `.py`, etc.).

```bash
node index.js "summarize this" --file ./report.pdf
node index.js "find action items" --file ./meeting.docx
node index.js "analyze this data" --file ./sales.csv
node index.js "review this code" --file ./app.js
node index.js "explain this" --file ./notes.txt
```

File contents are extracted and appended to your prompt. Files over 8,000 characters are automatically truncated.

### Override models

Use `--models` to specify any Ollama models at runtime, without changing the code:

```bash
node index.js "explain recursion" --models mistral:latest,llama3.2:latest,phi4-mini:latest
```

### Run sequentially

By default, all models run in parallel. Use `--sequential` to run them one at a time (recommended when hardware can't handle multiple models simultaneously):

```bash
node index.js "explain recursion" --sequential
```

### Save output to markdown

```bash
node index.js "explain recursion" --output results.md
```

## CLI Options

| Option | Description |
|--------|-------------|
| `"prompt"` | The prompt to send to all models (required) |
| `--file <path>` | Attach a file for context (.txt .md .pdf .docx .csv or code files) |
| `--models <a,b,c>` | Comma-separated Ollama model IDs to override defaults |
| `--sequential` | Run models one at a time instead of in parallel |
| `--output <file.md>` | Save results to a markdown file |

## Configuring Models

The code ships with a set of pre-configured default models. When run without `--models`, these defaults are used.

### Changing the default models

Edit the `DEFAULT_MODELS` array in **`index.js`** (near the top of the file):

```javascript
const DEFAULT_MODELS = [
  { id: "mistral:latest",      label: "Mistral"     },
  { id: "gemma3:latest",       label: "Gemma 3"     },
  { id: "deepseek-r1:latest",  label: "DeepSeek R1" },
  { id: "qwen3:latest",        label: "Qwen 3"      },
  { id: "phi4-mini:latest",    label: "Phi-4 Mini"  },
];
```

- **`id`** — must match the exact Ollama model ID (run `ollama list` to see installed models)
- **`label`** — the display name shown in terminal output and comparison tables

### Adding a model

1. Pull it from Ollama:
   ```bash
   ollama pull llama3.2:latest
   ```
2. **Option A** — use `--models` at runtime (no code changes):
   ```bash
   node index.js "hello" --models mistral:latest,llama3.2:latest
   ```
3. **Option B** — add it to `DEFAULT_MODELS` in `index.js`:
   ```javascript
   { id: "llama3.2:latest", label: "Llama 3.2" },
   ```

### Removing a model

Delete or comment out the corresponding line in the `DEFAULT_MODELS` array in `index.js`.

### Timeout

The per-model timeout is configured in **`ollama.js`** at the top of the file:

```javascript
const TIMEOUT_MS = 600_000; // 10 minutes
```

Adjust this value if larger models need more time, or reduce it for faster failures.

## Output

Each model's result is displayed with stats first, then the response:

```
════════════════════════════════════════════
🤖  Model Name
════════════════════════════════════════════
⏱  12.3s  |  📥 24 in  📤 310 out  |  ⚡ 45 tok/s  |  💾 Load: 0.8s

[response text]
```

After all models finish, a comparison table and ranked summary are shown:

```
┌─────────────┬───────┬────────┬─────────┬─────────┬───────┐
│ Model       │ Time  │ In Tok │ Out Tok │ Tok/sec │ Cost  │
├─────────────┼───────┼────────┼─────────┼─────────┼───────┤
│ 🥇 Model A   │ 2.8s  │ 24     │ 278     │ 52      │ $0.00 │
│ 🥈 Model B   │ 3.2s  │ 24     │ 312     │ 45      │ $0.00 │
│ 🥉 Model C   │ 5.1s  │ 24     │ 287     │ 38      │ $0.00 │
└─────────────┴───────┴────────┴─────────┴─────────┴───────┘

📊 Rankings by Category:

  🏆 Fastest response:    Model A (2.8s)
  ⚡ Highest throughput:   Model A (52 tok/s)
  💾 Fastest model load:   Model B (0.6s)
  📝 Most verbose:         Model B (312 tokens)
  🎯 Most concise:         Model C (278 tokens)
```

Models are ranked by total response time. The top 3 receive medal icons.

## Supported File Types

| Extension | Method |
|-----------|--------|
| `.txt` `.md` | Read as UTF-8 |
| `.js` `.ts` `.py` `.java` `.go` `.rs` `.rb` `.php` `.c` `.cpp` etc. | Read as UTF-8 |
| `.pdf` | Extracted via pdf-parse |
| `.docx` | Extracted via mammoth |
| `.csv` | Parsed via csv-parse |

Unsupported file types will show an error with the list of supported extensions.

## Project Structure

```
llm-compare/
├── index.js          # Entry point, CLI arg parsing, default model config
├── ollama.js         # Ollama API calls, timeout config
├── fileReader.js     # File input handling
├── display.js        # Terminal output formatting + markdown export
├── package.json
└── README.md
```

| File | What to edit |
|------|-------------|
| `index.js` | Default models (`DEFAULT_MODELS` array), CLI flags |
| `ollama.js` | Timeout (`TIMEOUT_MS`), Ollama API URL |
| `fileReader.js` | Supported file types, truncation limit |
| `display.js` | Output formatting, comparison table, ranking categories |

## Troubleshooting

| Error | Solution |
|-------|----------|
| "Ollama not running" | Start Ollama with `ollama serve` |
| "Model not installed" | Run `ollama pull <model>` |
| "Model timed out" | Use `--sequential` mode, try fewer models, or increase `TIMEOUT_MS` in `ollama.js` |
| "Unsupported file type" | Check supported extensions above |

## Notes

- Any model available in Ollama can be used — just pull it and either pass it via `--models` or add it to the defaults in `index.js`.
- Models with `<think>` tags (like DeepSeek R1) are handled automatically — thinking content is stripped from the response and thinking time is shown in the stats.
- All models run locally via Ollama — cost is always `$0.00`.
- Use `--sequential` mode on machines with limited RAM/GPU, as running multiple models in parallel can cause timeouts.
