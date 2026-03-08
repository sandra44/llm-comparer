import { BaseProvider } from "./base.js";
import { getApiKey } from "../config.js";
import { calculateCost } from "../pricing.js";

const TIMEOUT_MS = 300_000;

export class OpenAIProvider extends BaseProvider {
  async queryModel(modelId, prompt) {
    const apiKey = getApiKey("openai");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const [data, timeSeconds] = await this.timed(async () => {
        const res = await fetch("https://api.openai.com/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: modelId,
            messages: [{ role: "user", content: prompt }],
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const body = await res.text();
          throw new Error(`OpenAI API error (${res.status}): ${body}`);
        }

        return res.json();
      });

      const choice = data.choices?.[0];
      const responseText = choice?.message?.content || "";
      const inputTokens = data.usage?.prompt_tokens || 0;
      const outputTokens = data.usage?.completion_tokens || 0;
      const tokensPerSec =
        timeSeconds > 0 ? Math.round(outputTokens / timeSeconds) : 0;

      return {
        response: responseText.trim(),
        inputTokens,
        outputTokens,
        timeSeconds,
        tokensPerSec,
        loadSeconds: 0,
        thinkingSeconds: null,
        cost: calculateCost(modelId, inputTokens, outputTokens),
      };
    } catch (err) {
      if (err.name === "AbortError") {
        throw new Error(`OpenAI request timed out after 300s`);
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
}
