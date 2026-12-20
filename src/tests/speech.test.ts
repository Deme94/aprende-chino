import { describe, expect, it } from 'vitest';
import { normalizeAudioKey, rankChineseVoices } from '../utils/speech';

describe('Chinese speech helpers', () => {
  it('normalizes whitespace for audio manifest lookup', () => {
    expect(normalizeAudioKey('  你好   世界  ')).toBe('你好 世界');
  });

  it('ranks zh-CN neural Mandarin voices above others and excludes English/Spanish/Cantonese', () => {
    const mockVoices = [
      { name: 'Google US English', lang: 'en-US' },
      { name: 'Google español', lang: 'es-ES' },
      { name: 'Cantonese Hong Kong', lang: 'zh-HK' },
      { name: 'Microsoft Xiaoxiao Online (Natural) - Chinese (Mainland)', lang: 'zh-CN' },
    ] as SpeechSynthesisVoice[];

    const ranked = rankChineseVoices(mockVoices);
    expect(ranked[0].lang).toBe('zh-CN');
    expect(ranked.some((v) => v.lang === 'en-US')).toBe(false);
    expect(ranked.some((v) => v.lang === 'es-ES')).toBe(false);
  });
});
