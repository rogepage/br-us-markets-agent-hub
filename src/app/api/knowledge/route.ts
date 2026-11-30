import { NextResponse } from 'next/server';
import { DEFAULT_PROVIDER_MODELS } from '../../../domain/value-objects/request-context';
import { getAppContainer } from '../../../infrastructure/di/container';

export async function GET(): Promise<NextResponse> {
  const container = getAppContainer();
  const stats = await container.knowledgeRetrieverPort.getStats();
  const items = await container.knowledgeRetrieverPort.listAllItems();

  return NextResponse.json(
    {
      status: 'healthy',
      serverKeysConfigured: {
        gemini: Boolean(
          process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY
        ),
        openai: Boolean(process.env.OPENAI_API_KEY),
        anthropic: Boolean(process.env.ANTHROPIC_API_KEY),
        groq: Boolean(process.env.GROQ_API_KEY),
        openrouter: Boolean(process.env.OPENROUTER_API_KEY),
      },
      stats,
      sampleQuestions: {
        BR: items
          .filter((i) => i.market === 'BR')
          .slice(0, 4)
          .map((i) => ({ id: i.id, topic: i.topic, question: i.question })),
        US: items
          .filter((i) => i.market === 'US')
          .slice(0, 4)
          .map((i) => ({ id: i.id, topic: i.topic, question: i.question })),
        SHARED: items
          .filter((i) => i.market === 'SHARED')
          .slice(0, 3)
          .map((i) => ({ id: i.id, topic: i.topic, question: i.question })),
      },
      supportedProviders: [
        {
          id: 'gemini',
          name: 'Google Gemini (Padrão Gratuito PoC)',
          defaultModel: DEFAULT_PROVIDER_MODELS.gemini,
          models: [
            'gemini-3-flash-preview',
            'gemini-3.1-flash-lite',
            'gemini-flash-lite-latest',
            'gemini-3.8-flash',
          ],
          requiresUserKey: false,
        },
        {
          id: 'openai',
          name: 'OpenAI (BYOK)',
          defaultModel: DEFAULT_PROVIDER_MODELS.openai,
          models: ['gpt-4o-mini', 'gpt-4o'],
          requiresUserKey: true,
        },
        {
          id: 'anthropic',
          name: 'Anthropic Claude (BYOK)',
          defaultModel: DEFAULT_PROVIDER_MODELS.anthropic,
          models: ['claude-3-5-haiku-latest', 'claude-3-7-sonnet-latest'],
          requiresUserKey: true,
        },
        {
          id: 'groq',
          name: 'Groq Cloud (BYOK)',
          defaultModel: DEFAULT_PROVIDER_MODELS.groq,
          models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
          requiresUserKey: true,
        },
        {
          id: 'openrouter',
          name: 'OpenRouter (BYOK)',
          defaultModel: DEFAULT_PROVIDER_MODELS.openrouter,
          models: [
            'google/gemini-2.0-flash-001',
            'openai/gpt-4o-mini',
            'anthropic/claude-3.5-haiku',
          ],
          requiresUserKey: true,
        },
      ],
    },
    { status: 200 }
  );
}
