import { renderHook } from '@testing-library/react';

import { useClientVersion } from './useVersion';

describe('useClientVersion', () => {
  it('is defined', () => {
    expect(useClientVersion).toBeDefined();
  });

  it('returns client version', () => {
    const { result } = renderHook(() => useClientVersion());

    expect(result.current).toBeDefined();
    expect(typeof result.current).toBe('string');
  });

  it('returns a non-empty version string', () => {
    const { result } = renderHook(() => useClientVersion());

    const version = result.current.replace(/"/g, '');
    expect(version.length).toBeGreaterThan(0);
  });

  it('returns version string', () => {
    const { result } = renderHook(() => useClientVersion());

    expect(result.current).toBeTruthy();
  });
});
