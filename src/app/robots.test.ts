import { describe, expect, it } from 'vitest';
import robots, { AI_BOTS } from './robots';

describe('robots.txt', () => {
  it('buscadores podem rastrear, para lerem o noindex; bots de IA ficam de fora', () => {
    const out = robots();
    expect(out.rules).toEqual([
      { userAgent: '*', allow: '/' },
      { userAgent: [...AI_BOTS], disallow: '/' },
    ]);
    expect(AI_BOTS).toContain('GPTBot');
    expect(AI_BOTS).toContain('ClaudeBot');
  });

  it('sem sitemap: não há página para indexar', () => {
    expect(robots()).not.toHaveProperty('sitemap');
  });
});
