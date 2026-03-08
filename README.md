# llm-compare

A Node.js CLI tool that sends the same prompt to multiple LLM models running locally via [Ollama](https://ollama.com) and compares their responses side by side — including speed, token counts, and throughput.

## Prerequisites

1. **Install Ollama** from [ollama.com](https://ollama.com)
2. **Start Ollama**:
   ```bash
   ollama serve
   ```
3. **Pull the default models**:
   ```bash
   ollama pull mistral:latest
   ollama pull gemma3:latest
   ollama pull deepseek-r1:latest
   ollama pull qwen3:latest
   ollama pull phi4-mini:latest
   ```
4. **Verify** models are ready:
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

Use any models installed in Ollama:

```bash
node index.js "explain recursion" --models mistral:latest,phi4-mini:latest
```

### Run sequentially

By default, all models run in parallel. Use `--sequential` to run them one at a time (useful when hardware can't handle multiple models simultaneously):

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

## Default Models

| Model | ID | Size |
|-------|----|------|
| Mistral | `mistral:latest` | 4.4 GB |
| Gemma 3 | `gemma3:latest` | 3.3 GB |
| DeepSeek R1 | `deepseek-r1:latest` | 5.2 GB |
| Qwen 3 | `qwen3:latest` | 5.2 GB |
| Phi-4 Mini | `phi4-mini:latest` | 2.5 GB |

To change defaults, edit the `DEFAULT_MODELS` array in `index.js`.

## Output

Each model's result is displayed with stats first, then the response:

```
════════════════════════════════════════════
🤖  Mistral
════════════════════════════════════════════
⏱  38.5s  |  📥 7 in  📤 361 out  |  ⚡ 28 tok/s  |  💾 Load: 15.5s

[response text]
```

After all models finish, a comparison table and ranked summary are shown:

```
┌────────────────┬────────┬────────┬─────────┬─────────┬───────┐
│ Model          │ Time   │ In Tok │ Out Tok │ Tok/sec │ Cost  │
├────────────────┼────────┼────────┼─────────┼─────────┼───────┤
│ 🥇 Mistral     │ 38.5s  │ 7      │ 361     │ 28      │ $0.00 │
│ 🥈 Gemma 3     │ 56.5s  │ 11     │ 1224    │ 33      │ $0.00 │
│ 🥉 DeepSeek R1 │ 106.1s │ 4      │ 1570    │ 17      │ $0.00 │
└────────────────┴────────┴────────┴─────────┴─────────┴───────┘

📊 Rankings by Category:

  🏆 Fastest response:    Mistral (38.5s)
  ⚡ Highest throughput:   Gemma 3 (33 tok/s)
  💾 Fastest model load:   DeepSeek R1 (11.7s)
  📝 Most verbose:         DeepSeek R1 (1570 tokens)
  🎯 Most concise:         Mistral (361 tokens)
```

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
├── index.js          # Entry point, CLI arg parsing
├── ollama.js         # Ollama API calls (shared for all models)
├── fileReader.js     # File input handling
├── display.js        # Terminal output formatting + markdown export
├── package.json
└── README.md
```

## Adding a New Model

1. Pull the model:
   ```bash
   ollama pull llama3.2:latest
   ```
2. Either use `--models` at runtime:
   ```bash
   node index.js "hello" --models mistral:latest,llama3.2:latest
   ```
3. Or add it to `DEFAULT_MODELS` in `index.js`:
   ```javascript
   { id: "llama3.2:latest", label: "Llama 3.2" },
   ```

## Troubleshooting

| Error | Solution |
|-------|----------|
| "Ollama not running" | Start Ollama with `ollama serve` |
| "Model not installed" | Run `ollama pull <model>` |
| "Model timed out" | Use `--sequential` mode or try fewer models |
| "Unsupported file type" | Check supported extensions above |

## Notes

- DeepSeek R1 uses `<think>` tags for reasoning — these are automatically stripped from the displayed output, with thinking time shown in the stats.
- The timeout is set to 10 minutes (600s) per model. Large models on limited hardware may need sequential mode.
- All models run locally — cost is always `$0.00`.
