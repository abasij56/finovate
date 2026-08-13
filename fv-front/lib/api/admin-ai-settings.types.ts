export type AIProviderType =
  | 'gapgpt'
  | 'openai'
  | 'openrouter'
  | 'ollama'
  | 'mock';

export type AITaskType =
  | 'STRATEGIC_ANALYSIS'
  | 'SIMULATION'
  | 'GENERAL';

export interface AiProviderConfigItem {
  provider: AIProviderType;
  isEnabled: boolean;
  baseUrl?: string | null;
  model?: string | null;
  fallbackModel?: string | null;
  maxRetries?: number | null;
  apiKeyConfigured: boolean;
  apiKeyMasked?: string | null;
  apiKeySource: 'db' | 'env' | 'none';
}

export interface AiTaskOverrideItem {
  task: AITaskType;
  provider: AIProviderType | null;
}

export interface AiSettingsResponse {
  defaultProvider: AIProviderType;
  providers: AiProviderConfigItem[];
  taskOverrides: AiTaskOverrideItem[];
  supportedProviders: AIProviderType[];
  supportedTasks: AITaskType[];
}

export interface UpdateAiProviderConfig {
  provider: AIProviderType;
  isEnabled?: boolean;
  apiKey?: string | null;
  baseUrl?: string | null;
  model?: string | null;
  fallbackModel?: string | null;
  maxRetries?: number | null;
}

export interface UpdateAiTaskOverride {
  task: AITaskType;
  provider?: AIProviderType | null;
}

export interface UpdateAiSettingsPayload {
  defaultProvider: AIProviderType;
  providers: UpdateAiProviderConfig[];
  taskOverrides: UpdateAiTaskOverride[];
}

export interface TestAiConnectionPayload {
  provider?: AIProviderType;
}

export interface TestAiConnectionResult {
  ok: boolean;
  provider: AIProviderType;
  model?: string;
  latencyMs: number;
  contentPreview?: string;
  error?: string;
}
