import { BaseProvider } from "./base.js";
import { getApiKey } from "../config.js";
import { calculateCost } from "../pricing.js";

const TIMEOUT_MS = 300_000;

export class GoogleProvider extends BaseProvider {
  async queryModel(modelId, prompt) {
    const apiKey = getApiKey("google");

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelId}:generateContent?key=${apiKey}`;

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);

    try {
      const [data, timeSeconds] = await this.timed(async () => {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
          }),
          signal: controller.signal,
        });

        if (!res.ok) {
          const body = await res.text();
          throw new Error(`Google API error (${res.status}): ${body}`);
        }

        return res.json();
      });

      const responseText =
        data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text)
          .join("") || "";
      const inputTokens =
        data.usageMetadata?.promptTokenCount || 0;
      const outputTokens =
        data.usageMetadata?.candidatesTokenCount || 0;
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
        throw new Error(`Google API request timed out after 300s`);
      }
      throw err;
    } finally {
      clearTimeout(timer);
    }
  }
}
