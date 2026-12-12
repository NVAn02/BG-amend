import { describe, expect, it } from 'vitest';
import {
  resolveUserIdentity,
  validateAndNormalizeBpmContext,
} from '@/context/bpm-context.schema.js';
import { DEFAULT_TAB } from '@/constants/tabs.config.js';

describe('bpm-context.schema', () => {
  it('chuẩn hóa và deep-freeze context hợp lệ, giữ nguyên group lạ và bỏ legacy keys', () => {
    const raw = {
      env: 'uat',
      api: {
        baseUrl: 'https://bpm.example.local/api/',
        timeoutMs: 15000,
        endpoints: {
          getAmendDetail: { path: '/amend/detail', method: 'get' },
          gateway: '/gw',
          emptyFallback: '',
        },
      },
      user: {
        userId: 'rm01',
        fullName: 'Trần Minh',
        roles: ['RM'],
      },
      ui: { initialTab: 'unknownTab' },
      amend: { bpmId: 'BPM-001', cifNo: '999999' },
      bpm: { system: { user_id: 'bpm_user_01', user_fullName: 'BPM Trần Minh' } },
      callbacks: { onError: () => {} },
      auth: { token: 'legacy' },
    };

    const ctx = validateAndNormalizeBpmContext(raw);

    expect(Object.isFrozen(ctx)).toBe(true);
    expect(Object.isFrozen(ctx.api)).toBe(true);
    expect(ctx.api.baseUrl).toBe('https://bpm.example.local/api');
    expect(ctx.api.endpoints.getAmendDetail).toEqual({ path: '/amend/detail', method: 'GET' });
    expect(ctx.api.endpoints.gateway).toEqual({ path: '/gw', method: 'POST' });
    expect(ctx.api.endpoints.emptyFallback).toEqual({ path: '', method: 'POST' });
    expect(ctx.ui.initialTab).toBe(DEFAULT_TAB);
    expect(ctx.amend).toEqual({ bpmId: 'BPM-001', cifNo: '999999' });
    expect(ctx.callbacks).toBeUndefined();
    expect(ctx.auth).toBeUndefined();

    expect(resolveUserIdentity(ctx)).toEqual({
      userId: 'bpm_user_01',
      fullName: 'BPM Trần Minh',
      branchCode: '',
    });
  });

  it('tắt timeout khi timeoutMs là 0, null hoặc undefined', () => {
    expect(validateAndNormalizeBpmContext({ api: { timeoutMs: 0 } }).api.timeoutMs).toBeNull();
    expect(validateAndNormalizeBpmContext({ api: { timeoutMs: null } }).api.timeoutMs).toBeNull();
    expect(validateAndNormalizeBpmContext({}).api.timeoutMs).toBeNull();
  });

  it('ném lỗi liệt kê rõ đường dẫn field khi context sai', () => {
    expect(() =>
      validateAndNormalizeBpmContext({
        api: {
          baseUrl: 123,
          timeoutMs: -5,
          endpoints: {
            badPath: { path: 'no-leading-slash', method: 'INVALID' },
          },
        },
        user: { roles: [123] },
        services: { getAmendDetail: 'not-a-fn' },
      })
    ).toThrow(/api\.baseUrl[\s\S]*api\.timeoutMs[\s\S]*api\.endpoints\.badPath[\s\S]*user\.roles[\s\S]*services\.getAmendDetail/);
  });
});
