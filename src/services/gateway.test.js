import { afterEach, describe, expect, it, vi } from 'vitest';
import axios from 'axios';
import { callService } from '@/services/gateway.js';
import { resetBpmContext, setBpmContext } from '@/context/bpm-context.store.js';

vi.mock('axios', () => ({
  default: {
    request: vi.fn(),
  },
}));

describe('services/gateway callService', () => {
  afterEach(() => {
    resetBpmContext();
    vi.clearAllMocks();
  });

  it('ưu tiên host binding context.services[op] theo shape callback BPM', async () => {
    const binding = vi.fn(({ params, load }) => {
      load({ response: { status: 'OK', data: { id: params.id } } });
    });

    setBpmContext({
      api: {
        baseUrl: 'https://local.test',
        endpoints: { getAmendDetail: { path: '/should-not-call', method: 'GET' } },
      },
      services: { getAmendDetail: binding },
    });

    const res = await callService('getAmendDetail', { id: 'BG-1' });
    expect(binding).toHaveBeenCalledTimes(1);
    expect(axios.request).not.toHaveBeenCalled();
    expect(res).toEqual({ response: { status: 'OK', data: { id: 'BG-1' } } });
  });

  it('gọi REST trực tiếp khi LOCAL có cấu hình api.endpoints[op]', async () => {
    axios.request.mockResolvedValueOnce({
      data: { response: { status: 'SUCCESS', data: { found: true } } },
    });

    setBpmContext({
      api: {
        baseUrl: '/bas/api',
        timeoutMs: 5000,
        endpoints: { getAmendDetail: { path: '/amend/detail', method: 'GET' } },
      },
    });

    const res = await callService('getAmendDetail', { bpmId: 'BPM-99' });
    expect(axios.request).toHaveBeenCalledWith({
      url: '/bas/api/amend/detail',
      method: 'GET',
      headers: {},
      timeout: 5000,
      params: { bpmId: 'BPM-99' },
    });
    expect(res.response.data).toEqual({ found: true });
  });

  it('fallback POST gateway với { funcName, body } khi không có endpoint riêng', async () => {
    axios.request.mockResolvedValueOnce({
      data: { response: { status: 'SUCCESS', data: { ok: 1 } } },
    });

    setBpmContext({
      api: {
        baseUrl: '/bas/api',
        timeoutMs: 0,
        endpoints: { gateway: '/gw' },
      },
    });

    await callService('saveNotes', { note: 'abc' });
    expect(axios.request).toHaveBeenCalledWith({
      url: '/bas/api/gw',
      method: 'POST',
      headers: {},
      data: { funcName: 'saveNotes', body: { note: 'abc' } },
    });
  });
});
