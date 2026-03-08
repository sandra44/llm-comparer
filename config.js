import dotenv from "dotenv";

dotenv.config();

const KEY_MAP = {
  openai: "OPENAI_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
  google: "GOOGLE_API_KEY",
};

export function getApiKey(provider) {
  const envVar = KEY_MAP[provider];
  if (!envVar) {
    throw new Error(`Unknown provider: ${provider}`);
  }

  const key = process.env[envVar];
  if (!key || key.startsWith("sk-your") || key.startsWith("your-")) {
    throw new Error(
      `Missing API key for ${provider}.\n` +
        `Set ${envVar} in your .env file (see .env.example).`
    );
  }

  return key;
}
