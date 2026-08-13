export enum AIProviderType {
  GAPGPT = 'gapgpt',
  OPENAI = 'openai',
  OPENROUTER = 'openrouter',
  OLLAMA = 'ollama',
  MOCK = 'mock',
}

export const SUPPORTED_AI_PROVIDERS = Object.values(AIProviderType);
