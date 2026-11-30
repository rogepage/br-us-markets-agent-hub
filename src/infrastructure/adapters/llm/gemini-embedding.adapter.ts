import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { embed } from 'ai';
import type { EmbeddingProviderPort } from '../../../domain/ports/outbound/embedding-provider.port';
import type { ProviderConfig } from '../../../domain/value-objects/request-context';

export class GeminiEmbeddingAdapter implements EmbeddingProviderPort {
  private readonly modelName: string;

  constructor(modelName = 'text-embedding-004') {
    this.modelName = modelName;
  }

  public async embedText(
    text: string,
    providerConfig?: ProviderConfig
  ): Promise<readonly number[] | null> {
    const apiKey =
      (providerConfig?.provider === 'gemini' ? providerConfig.apiKey : undefined) ||
      process.env.GEMINI_API_KEY ||
      process.env.GOOGLE_GENERATIVE_AI_API_KEY;

    if (!apiKey || apiKey === 'invalid-key') {
      return null;
    }

    try {
      const google = createGoogleGenerativeAI({ apiKey });
      const { embedding } = await embed({
        model: google.textEmbeddingModel(this.modelName),
        value: text,
      });
      return embedding;
    } catch {
      return null;
    }
  }
}
