import chalk from "chalk";
import Table from "cli-table3";
import fs from "fs";

function wrapText(text, width = 80) {
  const lines = [];
  for (const paragraph of text.split("\n")) {
    if (paragraph.length <= width) {
      lines.push(paragraph);
      continue;
    }
    let remaining = paragraph;
    while (remaining.length > width) {
      let breakAt = remaining.lastIndexOf(" ", width);
      if (breakAt === -1) breakAt = width;
      lines.push(remaining.slice(0, breakAt));
      remaining = remaining.slice(breakAt + 1);
    }
    if (remaining) lines.push(remaining);
  }
  return lines.join("\n");
}

export function printHeader(prompt, fileInfo, modelCount, sequential) {
  const truncatedPrompt =
    prompt.length > 80 ? prompt.slice(0, 80) + "..." : prompt;
  console.log(`\n🔍 Prompt: "${truncatedPrompt}"`);

  if (fileInfo) {
    console.log(
      `📎 File: ${fileInfo.fileName} (${fileInfo.originalLength.toLocaleString()} chars extracted)`
    );
  }

  const mode = sequential ? "sequentially" : "in parallel";
  console.log(`🚀 Querying ${modelCount} models ${mode}...\n`);
}

export function printModelResult(label, result) {
  const sep = "═".repeat(44);
  console.log(chalk.cyan(sep));
  console.log(chalk.cyan.bold(`🤖  ${label}`));
  console.log(chalk.cyan(sep));

  if (result.error) {
    console.log(chalk.red(`❌ Error: ${result.error}`));
    console.log();
    return;
  }

  let statsLine = `⏱  ${result.timeSeconds}s  |  📥 ${result.inputTokens} in  📤 ${result.outputTokens} out  |  ⚡ ${result.tokensPerSec} tok/s  |  💾 Load: ${result.loadSeconds}s`;
  if (result.thinkingSeconds !== null) {
    statsLine += `  |  💭 Thinking: ${result.thinkingSeconds}s`;
  }
  console.log(chalk.gray(statsLine));
  console.log();
  console.log(wrapText(result.response));
  console.log();
}

export function printComparisonTable(results) {
  // Sort by time ascending
  const sorted = [...results]
    .filter((r) => !r.error)
    .sort((a, b) => a.timeSeconds - b.timeSeconds);

  const medals = ["🥇", "🥈", "🥉"];

  const table = new Table({
    head: ["Model", "Time", "In Tok", "Out Tok", "Tok/sec", "Cost"],
    style: { head: ["cyan"] },
  });

  sorted.forEach((r, i) => {
    const medal = i < 3 ? medals[i] + " " : "   ";
    table.push([
      `${medal}${r.label}`,
      `${r.timeSeconds}s`,
      r.inputTokens,
      r.outputTokens,
      r.tokensPerSec,
      r.cost || "$0.00",
    ]);
  });

  console.log(table.toString());

  if (sorted.length > 0) {
    console.log();
    console.log(chalk.bold("📊 Rankings by Category:"));
    console.log();

    const fastest = sorted[0];
    const mostVerbose = [...sorted].sort(
      (a, b) => b.outputTokens - a.outputTokens
    )[0];
    const highestThroughput = [...sorted].sort(
      (a, b) => b.tokensPerSec - a.tokensPerSec
    )[0];
    const fastestLoad = [...sorted].sort(
      (a, b) => a.loadSeconds - b.loadSeconds
    )[0];
    const mostConcise = [...sorted].sort(
      (a, b) => a.outputTokens - b.outputTokens
    )[0];

    console.log(`  🏆 Fastest response:    ${chalk.green(fastest.label)} (${fastest.timeSeconds}s)`);
    console.log(`  ⚡ Highest throughput:   ${chalk.green(highestThroughput.label)} (${highestThroughput.tokensPerSec} tok/s)`);
    console.log(`  💾 Fastest model load:   ${chalk.green(fastestLoad.label)} (${fastestLoad.loadSeconds}s)`);
    console.log(`  📝 Most verbose:         ${chalk.green(mostVerbose.label)} (${mostVerbose.outputTokens} tokens)`);
    console.log(`  🎯 Most concise:         ${chalk.green(mostConcise.label)} (${mostConcise.outputTokens} tokens)`);
  }
  console.log();
}

export function saveMarkdown(outputPath, prompt, fileInfo, results) {
  const timestamp = new Date().toISOString().replace("T", " ").slice(0, 19);

  const sorted = [...results]
    .filter((r) => !r.error)
    .sort((a, b) => a.timeSeconds - b.timeSeconds);

  const medals = ["🥇", "🥈", "🥉"];

  let md = `# LLM Comparison — ${timestamp}\n\n`;
  md += `**Prompt:** ${prompt}\n`;
  if (fileInfo) {
    md += `**File:** ${fileInfo.fileName}\n`;
  }
  md += `**Models:** ${results.map((r) => r.label).join(", ")}\n\n`;
  md += `---\n\n`;

  for (const r of results) {
    md += `## 🤖 ${r.label}\n`;
    if (r.error) {
      md += `> ❌ Error: ${r.error}\n\n`;
    } else {
      let meta = `⏱ ${r.timeSeconds}s | ${r.inputTokens} in / ${r.outputTokens} out | ${r.tokensPerSec} tok/s`;
      if (r.thinkingSeconds !== null) {
        meta += ` | 💭 Thinking: ${r.thinkingSeconds}s`;
      }
      md += `> ${meta}\n\n`;
      md += `${r.response}\n\n`;
    }
    md += `---\n\n`;
  }

  md += `## Comparison Table\n\n`;
  md += `| Model | Time | In | Out | Tok/sec |\n`;
  md += `|-------|------|----|-----|---------|\n`;

  sorted.forEach((r, i) => {
    const medal = i < 3 ? medals[i] + " " : "   ";
    md += `| ${medal}${r.label} | ${r.timeSeconds}s | ${r.inputTokens} | ${r.outputTokens} | ${r.tokensPerSec} |\n`;
  });

  md += `\n`;

  if (sorted.length > 0) {
    const fastest = sorted[0];
    const mostVerbose = [...sorted].sort(
      (a, b) => b.outputTokens - a.outputTokens
    )[0];
    const highestThroughput = [...sorted].sort(
      (a, b) => b.tokensPerSec - a.tokensPerSec
    )[0];
    const fastestLoad = [...sorted].sort(
      (a, b) => a.loadSeconds - b.loadSeconds
    )[0];
    const mostConcise = [...sorted].sort(
      (a, b) => a.outputTokens - b.outputTokens
    )[0];

    md += `## Rankings by Category\n\n`;
    md += `- 🏆 **Fastest response:** ${fastest.label} (${fastest.timeSeconds}s)\n`;
    md += `- ⚡ **Highest throughput:** ${highestThroughput.label} (${highestThroughput.tokensPerSec} tok/s)\n`;
    md += `- 💾 **Fastest model load:** ${fastestLoad.label} (${fastestLoad.loadSeconds}s)\n`;
    md += `- 📝 **Most verbose:** ${mostVerbose.label} (${mostVerbose.outputTokens} tokens)\n`;
    md += `- 🎯 **Most concise:** ${mostConcise.label} (${mostConcise.outputTokens} tokens)\n`;
  }

  fs.writeFileSync(outputPath, md, "utf-8");
  console.log(chalk.green(`📄 Results saved to ${outputPath}`));
}
