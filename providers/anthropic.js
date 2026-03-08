import { BaseProvider } from "./base.js";
import { getApiKey } from "../config.js";
import { calculateCost } from "../pricing.js";

const TIMEOUT_MS = 300_000;

export class AnthropicProvider extends BaseProvider {
  async queryModel(modelId, prompt) {
    const apiKey = getApiKey("anthropic");

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const [data, timeSeconds] = await this.timed(async () => {
        const res = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model: modelId,
            max_tokens: 4096,
            messages: [{ role: "user", content: prompt }],
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const body = await res.text();
          throw new Error(`Anthropic API error (${res.status}): ${body}`);
        }

        return res.json();
      });

      const responseText =
        data.content
          ?.filter((b) => b.type === "text")
          .map((b) => b.text)
          .join("") || "";
      const inputTokens = data.usage?.input_tokens || 0;
      const outputTokens = data.usage?.output_tokens || 0;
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
        throw new Error(`Anthropic request timed out after 300s`);
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
}
