export class BaseProvider {
  /**
   * Query a model and return a standardized result.
   * Subclasses must implement this method.
   *
   * @param {string} modelId - The model identifier (without provider prefix)
   * @param {string} prompt - The user prompt
   * @returns {Promise<{response, inputTokens, outputTokens, timeSeconds, tokensPerSec, loadSeconds, thinkingSeconds, cost}>}
   */
  async queryModel(modelId, prompt) {
    throw new Error("queryModel() must be implemented by subclass");
  }

  /**
   * Times an async function and returns [result, elapsedSeconds].
   */
  async timed(fn) {
    const start = performance.now();
    const result = await fn();
    const elapsed = (performance.now() - start) / 1000;
    return [result, parseFloat(elapsed.toFixed(1))];
  }
}
