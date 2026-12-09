import { renderHook } from '@testing-library/react';

import { useLocalize } from './useLocalize';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { language: 'en' }
  })
}));

jest.mock('@terrestris/shogun-util/dist/util/getLocalizedString', () => ({
  getLocalizedString: jest.fn((value: string | object, language: string) => {
    if (typeof value === 'string') {
      return value;
    }
    if (typeof value === 'object' && value !== null) {
      return (value as any)[language] || (value as any).en || JSON.stringify(value);
    }
    return value;
  })
}));

describe('useLocalize', () => {
  it('is defined', () => {
    expect(useLocalize).toBeDefined();
  });

  it('returns a function', () => {
    const { result } = renderHook(() => useLocalize());

    expect(typeof result.current).toBe('function');
  });

  it('localizes simple string', () => {
    const { result } = renderHook(() => useLocalize());

    const localized = result.current('test string' as any);
    expect(localized).toBe('test string');
  });

  it('localizes object with language properties', () => {
    const { result } = renderHook(() => useLocalize());

    const multilingualObj = {
      en: 'English text',
      de: 'German text',
      fr: 'French text'
    };

    const localized = result.current(multilingualObj as any);
    expect(localized).toBe('English text');
  });

  it('falls back to en when current language is not available', () => {
    const { result } = renderHook(() => useLocalize());

    const multilingualObj = {
      en: 'Default English',
      de: 'German text'
    };

    const localized = result.current(multilingualObj as any);
    expect(localized).toBe('Default English');
  });

  it('handles empty string', () => {
    const { result } = renderHook(() => useLocalize());

    const localized = result.current('');
    expect(localized).toBe('');
  });

  it('callback is memoized when language does not change', () => {
    const {
      result,
      rerender
    } = renderHook(() => useLocalize());
    const firstCallback = result.current;

    rerender();

    expect(result.current).toBe(firstCallback);
  });
});
