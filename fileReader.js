import fs from "fs";
import path from "path";
import pdfParse from "pdf-parse";
import mammoth from "mammoth";
import { parse } from "csv-parse/sync";

const MAX_CHARS = 8000;

const SUPPORTED_TEXT_EXTS = new Set([
  ".txt", ".md", ".js", ".ts", ".py", ".java", ".c", ".cpp", ".h",
  ".cs", ".go", ".rb", ".rs", ".php", ".sh", ".bash", ".zsh",
  ".html", ".css", ".scss", ".json", ".xml", ".yaml", ".yml",
  ".toml", ".ini", ".cfg", ".sql", ".r", ".swift", ".kt",
  ".scala", ".lua", ".pl", ".ex", ".exs", ".hs", ".ml",
  ".jsx", ".tsx", ".vue", ".svelte", ".astro",
]);

export async function readFile(filePath) {
  const resolved = path.resolve(filePath);

  if (!fs.existsSync(resolved)) {
    throw new Error(`File not found: ${resolved}`);
  }

  const ext = path.extname(resolved).toLowerCase();
  let text;

  if (ext === ".pdf") {
    const buffer = fs.readFileSync(resolved);
    const data = await pdfParse(buffer);
    text = data.text;
  } else if (ext === ".docx") {
    const result = await mammoth.extractRawText({ path: resolved });
    text = result.value;
  } else if (ext === ".csv") {
    const raw = fs.readFileSync(resolved, "utf-8");
    const records = parse(raw, { columns: true, skip_empty_lines: true });
    text = records.map((row) => JSON.stringify(row)).join("\n");
  } else if (SUPPORTED_TEXT_EXTS.has(ext)) {
    text = fs.readFileSync(resolved, "utf-8");
  } else {
    throw new Error(
      `Unsupported file type: ${ext}\n` +
        `Supported: .txt .md .js .ts .py .java .c .cpp .cs .go .rb .rs .php .sh .html .css .json .xml .yaml .yml .sql .pdf .docx .csv (and more code files)`
    );
  }

  const originalLength = text.length;

  if (text.length > MAX_CHARS) {
    text =
      text.slice(0, MAX_CHARS) +
      `\n\n[...truncated — original length: ${originalLength} chars]`;
  }

  return { text, originalLength, fileName: path.basename(resolved) };
}

export function buildPromptWithFile(userPrompt, fileText) {
  return `${userPrompt}\n\n---FILE CONTENTS---\n\n${fileText}`;
}
