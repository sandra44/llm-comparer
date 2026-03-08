const OLLAMA_URL = "http://localhost:11434/api/generate";
const TIMEOUT_MS = 600_000;

export async function queryModel(modelId, prompt) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const res = await fetch(OLLAMA_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: modelId, prompt, stream: false }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const body = await res.text();
      if (res.status === 404 || body.includes("not found")) {
        throw new Error(
          `Model not installed. Run: ollama pull ${modelId}`
        );
      }
      throw new Error(`Ollama API error (${res.status}): ${body}`);
    }

    const data = await res.json();

    const totalDuration = data.total_duration || 0;
    const evalDuration = data.eval_duration || 0;
    const loadDuration = data.load_duration || 0;
    const evalCount = data.eval_count || 0;
    const promptEvalCount = data.prompt_eval_count || 0;

    const timeSeconds = totalDuration / 1e9;
    const tokensPerSec =
      evalDuration > 0 ? evalCount / (evalDuration / 1e9) : 0;
    const loadSeconds = loadDuration / 1e9;

    let responseText = data.response || "";
    let thinkingSeconds = null;

    // Handle DeepSeek R1 <think> tags
    const thinkMatch = responseText.match(/<think>([\s\S]*?)<\/think>/);
    if (thinkMatch) {
      responseText = responseText.replace(/<think>[\s\S]*?<\/think>\s*/, "");
      // Estimate thinking time as proportion of eval duration based on token ratio
      const thinkTokenEstimate = thinkMatch[1].split(/\s+/).length;
      const totalTokenEstimate = (data.response || "").split(/\s+/).length;
      if (totalTokenEstimate > 0) {
        thinkingSeconds =
          (thinkTokenEstimate / totalTokenEstimate) * (evalDuration / 1e9);
      }
    }

    return {
      response: responseText.trim(),
      inputTokens: promptEvalCount,
      outputTokens: evalCount,
      timeSeconds: parseFloat(timeSeconds.toFixed(1)),
      tokensPerSec: parseFloat(tokensPerSec.toFixed(0)),
      loadSeconds: parseFloat(loadSeconds.toFixed(1)),
      thinkingSeconds: thinkingSeconds
        ? parseFloat(thinkingSeconds.toFixed(1))
        : null,
      cost: "$0.00 (local)",
    };
  } catch (err) {
    if (err.name === "AbortError") {
      throw new Error(`Model timed out after 600s`);
    }
    if (
      err.cause?.code === "ECONNREFUSED" ||
      err.message.includes("ECONNREFUSED") ||
      err.message.includes("fetch failed")
    ) {
      throw new Error("Ollama not running. Start with: ollama serve");
    }
    throw err;
  } finally {
    clearTimeout(timer);
  }
}
