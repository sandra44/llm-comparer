import { BaseProvider } from "./base.js";
import { queryModel as ollamaQuery } from "../ollama.js";

export class OllamaProvider extends BaseProvider {
  async queryModel(modelId, prompt) {
    return ollamaQuery(modelId, prompt);
  }
}
