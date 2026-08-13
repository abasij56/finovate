import { AIProviderType } from '../constants/ai-provider.type';

export class AIProviderException extends Error {
  constructor(
    message: string,
    readonly provider: AIProviderType,
  ) {
    super(message);
    this.name = 'AIProviderException';
  }
}
