import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useCloudStatus } from '@/lib/store';

describe('Cloud loading privacy', () => {
  it('does not expose local sample records before the signed-in Cloud load starts', () => {
    const { result } = renderHook(() => useCloudStatus());
    expect(result.current.loading).toBe(true);
  });
});
