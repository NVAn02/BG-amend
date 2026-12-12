import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  loadingStore,
  resetLoading,
  startLoading,
  withLoading,
} from '@/store/loading.store.js';

describe('loading.store', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    resetLoading();
  });

  afterEach(() => {
    resetLoading();
    vi.useRealTimers();
  });

  it('chống nhấp nháy: không hiển thị nếu operation kết thúc trước delayMs', () => {
    const done = startLoading('Nhanh');
    vi.advanceTimersByTime(100);
    expect(loadingStore.getState().visible).toBe(false);
    done();
    vi.advanceTimersByTime(300);
    expect(loadingStore.getState().visible).toBe(false);
  });

  it('ref-count nhiều operation đồng thời và ẩn sau minVisibleMs khi về 0', () => {
    const done1 = startLoading('Op 1');
    const done2 = startLoading('Op 2');

    vi.advanceTimersByTime(250);
    expect(loadingStore.getState().visible).toBe(true);
    expect(loadingStore.getState().activeCount).toBe(2);

    done1();
    done1(); // idempotent
    expect(loadingStore.getState().activeCount).toBe(1);
    expect(loadingStore.getState().visible).toBe(true);

    done2();
    expect(loadingStore.getState().activeCount).toBe(0);
    // Vẫn giữ tối thiểu 300ms
    expect(loadingStore.getState().visible).toBe(true);

    vi.advanceTimersByTime(300);
    expect(loadingStore.getState().visible).toBe(false);
  });

  it('withLoading tự động clear khi asyncFn throw', async () => {
    await expect(
      withLoading('Fail op', async () => {
        throw new Error('boom');
      })
    ).rejects.toThrow('boom');

    expect(loadingStore.getState().activeCount).toBe(0);
  });
});
