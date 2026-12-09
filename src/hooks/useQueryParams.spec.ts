import { renderHook } from '@testing-library/react';

import useQueryParams from './useQueryParams';

describe('useQueryParams', () => {
  const originalLocation = window.location;

  beforeEach(() => {
    delete (window as any).location;
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', {
      value: originalLocation,
      writable: true
    });
  });

  it('is defined', () => {
    expect(useQueryParams).toBeDefined();
  });

  it('returns URLSearchParams object', () => {
    Object.defineProperty(window, 'location', {
      value: { search: '?key=value' },
      writable: true
    });

    const { result } = renderHook(() => useQueryParams());

    expect(result.current).toBeInstanceOf(URLSearchParams);
  });

  it('parses query parameters correctly', () => {
    Object.defineProperty(window, 'location', {
      value: { search: '?foo=bar&baz=qux' },
      writable: true
    });

    const { result } = renderHook(() => useQueryParams());

    expect(result.current.get('foo')).toBe('bar');
    expect(result.current.get('baz')).toBe('qux');
  });

  it('handles empty search string', () => {
    Object.defineProperty(window, 'location', {
      value: { search: '' },
      writable: true
    });

    const { result } = renderHook(() => useQueryParams());

    expect(result.current.toString()).toBe('');
    expect(result.current.get('anykey')).toBeNull();
  });

  it('handles multiple values for same parameter', () => {
    Object.defineProperty(window, 'location', {
      value: { search: '?color=red&color=blue' },
      writable: true
    });

    const { result } = renderHook(() => useQueryParams());

    expect(result.current.getAll('color')).toEqual(['red', 'blue']);
  });

  it('handles encoded special characters', () => {
    Object.defineProperty(window, 'location', {
      value: { search: '?search=hello%20world&email=test%40example.com' },
      writable: true
    });

    const { result } = renderHook(() => useQueryParams());

    expect(result.current.get('search')).toBe('hello world');
    expect(result.current.get('email')).toBe('test@example.com');
  });

  it('memoizes result when search string does not change', () => {
    Object.defineProperty(window, 'location', {
      value: { search: '?key=value' },
      writable: true
    });

    const {
      result,
      rerender
    } = renderHook(() => useQueryParams());
    const firstResult = result.current;

    rerender();

    expect(result.current).toBe(firstResult);
  });

  it('creates new URLSearchParams when search string changes', () => {
    Object.defineProperty(window, 'location', {
      value: { search: '?key=value1' },
      writable: true
    });

    const {
      result,
      rerender
    } = renderHook(() => useQueryParams());
    const firstResult = result.current;

    Object.defineProperty(window, 'location', {
      value: { search: '?key=value2' },
      writable: true
    });

    rerender();

    expect(result.current).not.toBe(firstResult);
    expect(result.current.get('key')).toBe('value2');
  });

  it('handles parameters without values', () => {
    Object.defineProperty(window, 'location', {
      value: { search: '?flag&key=value' },
      writable: true
    });

    const { result } = renderHook(() => useQueryParams());

    expect(result.current.has('flag')).toBe(true);
    expect(result.current.get('flag')).toBe('');
  });
});
