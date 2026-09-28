import type { MetadataRoute } from 'next';

/** Mesma lista do @usepresencia/seo (AI_BOTS). */
export const AI_BOTS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-SearchBot',
  'Claude-User',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'Applebot-Extended',
] as const;

/**
 * Buscadores podem rastrear: bloquear impediria que lessem o noindex, e a URL poderia aparecer
 * sem descrição. Bots de IA ficam de fora das páginas de captação dos tenants.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/' },
      { userAgent: [...AI_BOTS], disallow: '/' },
    ],
  };
}
