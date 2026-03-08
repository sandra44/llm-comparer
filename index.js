#!/usr/bin/env node

import { queryModel } from "./ollama.js";
import { readFile, buildPromptWithFile } from "./fileReader.js";
import {
  printHeader,
  printModelResult,
  printComparisonTable,
  saveMarkdown,
} from "./display.js";

const DEFAULT_MODELS = [
  { id: "mistral:latest", label: "Mistral" },
  { id: "gemma3:latest", label: "Gemma 3" },
  { id: "deepseek-r1:latest", label: "DeepSeek R1" },
  { id: "qwen3:latest", label: "Qwen 3" },
  { id: "phi4-mini:latest", label: "Phi-4 Mini" },
];

function parseArgs(argv) {
  const args = argv.slice(2);
  let prompt = null;
  let filePath = null;
  let models = null;
  let sequential = false;
  let output = null;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--file" && i + 1 < args.length) {
      filePath = args[++i];
    } else if (args[i] === "--models" && i + 1 < args.length) {
      models = args[++i].split(",").map((id) => ({
        id: id.trim(),
        label: id.trim().replace(/:.*$/, ""),
      }));
    } else if (args[i] === "--sequential") {
      sequential = true;
    } else if (args[i] === "--output" && i + 1 < args.length) {
      output = args[++i];
    } else if (!args[i].startsWith("--") && prompt === null) {
      prompt = args[i];
    }
  }

  if (!prompt) {
    console.log(`Usage: llm-compare "your prompt here" [options]

Options:
  --file <path>        Attach a file (.txt .md .js .pdf .docx .csv etc.)
  --models <a,b,c>     Comma-separated model IDs (override defaults)
  --sequential         Run models one at a time instead of in parallel
  --output <file.md>   Save results to a markdown file`);
    process.exit(1);
  }

  return {
    prompt,
    filePath,
    models: models || DEFAULT_MODELS,
    sequential,
    output,
  };
}

async function main() {
  const { prompt, filePath, models, sequential, output } = parseArgs(
    process.argv
  );

  let finalPrompt = prompt;
  let fileInfo = null;

  if (filePath) {
    try {
      const file = await readFile(filePath);
      fileInfo = file;
      finalPrompt = buildPromptWithFile(prompt, file.text);
    } catch (err) {
      console.error(`❌ File error: ${err.message}`);
      process.exit(1);
    }
  }

  printHeader(prompt, fileInfo, models.length, sequential);

  const results = [];

  if (sequential) {
    for (const model of models) {
      try {
        const result = await queryModel(model.id, finalPrompt);
        const entry = { ...result, label: model.label, error: null };
        results.push(entry);
        printModelResult(model.label, entry);
      } catch (err) {
        const entry = { label: model.label, error: err.message };
        results.push(entry);
        printModelResult(model.label, entry);
      }
    }
  } else {
    const promises = models.map(async (model) => {
      try {
        const result = await queryModel(model.id, finalPrompt);
        return { ...result, label: model.label, error: null };
      } catch (err) {
        return { label: model.label, error: err.message };
      }
    });

    const settled = await Promise.allSettled(promises);
    for (const s of settled) {
      const entry = s.status === "fulfilled" ? s.value : { label: "Unknown", error: s.reason?.message || "Unknown error" };
      results.push(entry);
      printModelResult(entry.label, entry);
    }
  }

  printComparisonTable(results);

  if (output) {
    saveMarkdown(output, prompt, fileInfo, results);
  }
}

main();
