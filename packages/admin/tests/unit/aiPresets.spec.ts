import { describe, expect, it } from 'vitest';
import { aiPresets, aiService, changeBase, choosePreset } from '../../src/lib/aiPresets';

describe('AI connection presets', () => {
  const cfg = {
    enabled: false,
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    apiKey: 'sk-t********key1',
    systemPrompt: 'keep me',
    customSkills: [{ id: 'test' }],
  };

  it.each(aiPresets)('sets up $name and leaves unrelated settings intact', (p) => {
    const next = choosePreset(cfg, p);
    expect(next).toMatchObject({
      enabled: true,
      model: p.model,
      baseUrl: p.baseUrl,
      systemPrompt: 'keep me',
      customSkills: cfg.customSkills,
    });
    expect(aiService(next).preset).toBe(p);
    expect(next.apiKey).toBe(
      p.id === 'local' ? 'ollama' : p.baseUrl === 'https://api.deepseek.com' ? cfg.apiKey : '',
    );
  });

  it('keeps same-service credentials for legacy addresses and clears them on service changes', () => {
    expect(changeBase(cfg, 'api.deepseek.com/v1/').apiKey).toBe(cfg.apiKey);
    expect(changeBase(cfg, 'https://api.deepseek.com/other').apiKey).toBe('');
    expect(changeBase(cfg, 'https://api.deepseek.com/v1?tenant=other').apiKey).toBe('');
    expect(changeBase(cfg, 'http://api.deepseek.com').apiKey).toBe('');
    expect(changeBase(cfg, 'https://api.deepseek.com.invalid').apiKey).toBe('');
    expect(changeBase({ ...cfg, apiKey: 'typed' }, 'https://other.example').apiKey).toBe('');
    expect(aiService(cfg).preset).toBeUndefined();
    expect(aiService({ ...cfg, model: 'deepseek-flash' }).preset?.id).toBe('flash');
  });
});
