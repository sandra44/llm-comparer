# llm-compare

A Node.js CLI tool that sends the same prompt to multiple LLM models and compares their responses side by side — including speed, token counts, throughput, and cost. Supports local models via [Ollama](https://ollama.com) and cloud APIs (OpenAI, Anthropic, Google Gemini).

## Prerequisites

### Local models (Ollama)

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

### Cloud models (optional)

1. Copy the environment template:
   ```bash
   cp .env.example .env
   ```
2. Add your API keys to `.env`:
   ```
   OPENAI_API_KEY=sk-...
   ANTHROPIC_API_KEY=sk-ant-...
   GOOGLE_API_KEY=AIza...
   ```
   You only need keys for the providers you plan to use.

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

Use `--models` to specify models at runtime. Model IDs use a provider prefix — no prefix defaults to Ollama.

**Specific Ollama models:**
```bash
node index.js "explain recursion" --models mistral:latest,llama3.2:latest,phi4-mini:latest
```

**Specific cloud model:**
```bash
node index.js "explain recursion" --models openai:gpt-4o
```

**Multiple models from the same provider:**
```bash
node index.js "explain recursion" --models openai:gpt-4o,openai:gpt-4o-mini,openai:o3-mini
```

**Mix local and cloud models:**
```bash
node index.js "explain recursion" --models mistral:latest,openai:gpt-4o,anthropic:claude-sonnet-4-6,google:gemini-2.0-flash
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

## Model ID Format

| Provider | Prefix | Example IDs |
|----------|--------|-------------|
| Ollama (local) | _(none)_ | `mistral:latest`, `gemma3:latest`, `deepseek-r1:latest` |
| OpenAI | `openai:` | `openai:gpt-4o`, `openai:gpt-4o-mini`, `openai:o3-mini` |
| Anthropic | `anthropic:` | `anthropic:claude-sonnet-4-6`, `anthropic:claude-haiku-3-5`, `anthropic:claude-opus-4-6` |
| Google Gemini | `google:` | `google:gemini-2.0-flash`, `google:gemini-1.5-pro`, `google:gemini-2.5-pro` |

No prefix defaults to Ollama for backward compatibility.

## CLI Options

| Option | Description |
|--------|-------------|
| `"prompt"` | The prompt to send to all models (required) |
| `--file <path>` | Attach a file for context (.txt .md .pdf .docx .csv or code files) |
| `--models <a,b,c>` | Comma-separated model IDs to override defaults |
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
  // Cloud models (uncomment and set API keys in .env):
  // { id: "openai:gpt-4o",                label: "GPT-4o"        },
  // { id: "anthropic:claude-sonnet-4-6",   label: "Claude Sonnet" },
  // { id: "google:gemini-2.0-flash",       label: "Gemini Flash"  },
];
```

- **`id`** — model ID with optional provider prefix (`openai:`, `anthropic:`, `google:`)
- **`label`** — the display name shown in terminal output and comparison tables

### Adding a model

1. For local models, pull from Ollama first:
   ```bash
   ollama pull llama3.2:latest
   ```
2. **Option A** — use `--models` at runtime (no code changes):
   ```bash
   node index.js "hello" --models mistral:latest,llama3.2:latest,openai:gpt-4o
   ```
3. **Option B** — add it to `DEFAULT_MODELS` in `index.js`:
   ```javascript
   { id: "llama3.2:latest", label: "Llama 3.2" },
   { id: "openai:gpt-4o", label: "GPT-4o" },
   ```

### Removing a model

Delete or comment out the corresponding line in the `DEFAULT_MODELS` array in `index.js`.

### Timeout

- **Ollama** timeout: configured in **`ollama.js`** — `600_000` ms (10 minutes)
- **Cloud providers** timeout: configured in each provider file under `providers/` — `300_000` ms (5 minutes)

## Cost Tracking

- **Ollama models** — always `$0.00 (local)`
- **Cloud models** — estimated cost based on token usage and published per-model pricing. Pricing data is in `pricing.js`.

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
┌─────────────┬───────┬────────┬─────────┬─────────┬─────────┐
│ Model       │ Time  │ In Tok │ Out Tok │ Tok/sec │ Cost    │
├─────────────┼───────┼────────┼─────────┼─────────┼─────────┤
│ 🥇 Model A   │ 2.8s  │ 24     │ 278     │ 52      │ $0.0021 │
│ 🥈 Model B   │ 3.2s  │ 24     │ 312     │ 45      │ $0.00   │
│ 🥉 Model C   │ 5.1s  │ 24     │ 287     │ 38      │ $0.0015 │
└─────────────┴───────┴────────┴─────────┴─────────┴─────────┘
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
├── index.js          # Entry point, CLI arg parsing, provider routing
├── config.js         # API key loading from .env
├── pricing.js        # Per-model pricing tables and cost calculation
├── ollama.js         # Ollama API calls, timeout config
├── fileReader.js     # File input handling
├── display.js        # Terminal output formatting + markdown export
├── providers/
│   ├── base.js       # Base provider class
│   ├── ollama.js     # Ollama provider (wraps ./ollama.js)
│   ├── openai.js     # OpenAI Chat Completions API
│   ├── anthropic.js  # Anthropic Messages API
│   └── google.js     # Google Gemini generateContent API
├── .env.example      # API key template
├── package.json
└── README.md
```

| File | What to edit |
|------|-------------|
| `index.js` | Default models (`DEFAULT_MODELS` array), CLI flags, provider routing |
| `config.js` | API key environment variable names |
| `pricing.js` | Per-model pricing rates |
| `ollama.js` | Ollama timeout (`TIMEOUT_MS`), API URL |
| `providers/*.js` | Cloud API endpoints, timeout, request format |
| `fileReader.js` | Supported file types, truncation limit |
| `display.js` | Output formatting, comparison table, ranking categories |

## Troubleshooting

| Error | Solution |
|-------|----------|
| "Ollama not running" | Start Ollama with `ollama serve` |
| "Model not installed" | Run `ollama pull <model>` |
| "Model timed out" | Use `--sequential` mode, try fewer models, or increase `TIMEOUT_MS` |
| "Missing API key for openai" | Add `OPENAI_API_KEY` to your `.env` file (see `.env.example`) |
| "Missing API key for anthropic" | Add `ANTHROPIC_API_KEY` to your `.env` file |
| "Missing API key for google" | Add `GOOGLE_API_KEY` to your `.env` file |
| "Unsupported file type" | Check supported extensions above |

## Notes

- Any model available in Ollama can be used — just pull it and either pass it via `--models` or add it to the defaults in `index.js`.
- Models with `<think>` tags (like DeepSeek R1) are handled automatically — thinking content is stripped from the response and thinking time is shown in the stats.
- Local models via Ollama are always free. Cloud model costs are estimated from published pricing.
- Use `--sequential` mode on machines with limited RAM/GPU, as running multiple models in parallel can cause timeouts.
- All cloud API calls use Node.js built-in `fetch` — no provider SDKs required.
