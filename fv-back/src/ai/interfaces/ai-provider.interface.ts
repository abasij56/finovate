export interface AiChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AiChatCompletionParams {
  model: string;
  messages: AiChatMessage[];
  temperature?: number;
}

export interface AiChatCompletionResult {
  content: string;
  model: string;
  provider: string;
}

export interface AiProvider {
  readonly name: string;
  chatCompletion(
    params: AiChatCompletionParams,
  ): Promise<AiChatCompletionResult>;
}
