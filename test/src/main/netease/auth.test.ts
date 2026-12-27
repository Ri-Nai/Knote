import { expect, test, vi, beforeEach } from 'vitest';

import { revalidateNeteaseSession, getNeteaseMe } from '../../../../src/main/netease/auth';
const { fetchProfile, current, clear, save } = vi.hoisted(() => ({
  fetchProfile: vi.fn(),
  current: vi.fn(),
  clear: vi.fn(),
  save: vi.fn()
}));
vi.mock('../../../../src/main/main', () => ({ dataUpdateEvent: vi.fn() }));
vi.mock('../../../../src/main/logger', () => ({ default: { warn: vi.fn(), info: vi.fn() } }));
vi.mock('../../../../src/main/netease/anonymousSession', () => ({}));
vi.mock('../../../../src/main/netease/client', () => ({
  callNeteaseForBody: fetchProfile,
  isNeteaseAuthError: (e: { code?: number }) => e.code === 301
}));
vi.mock('../../../../src/main/netease/session', () => ({
  readNeteaseSession: current,
  clearNeteaseSession: clear,
  updateNeteaseSessionProfile: save
}));
beforeEach(() => {
  vi.clearAllMocks();
  current.mockResolvedValue({ cookies: { MUSIC_U: 'test' } });
});
test('guest mode never asks for a private account', async () => {
  current.mockResolvedValueOnce(undefined);
  expect(await getNeteaseMe()).toBeUndefined();
  expect(fetchProfile).not.toHaveBeenCalled();
});
test('offline or incomplete status keeps session, explicit logout invalidates it', async () => {
  fetchProfile
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({})
    .mockRejectedValueOnce({ code: 301 });
  await revalidateNeteaseSession();
  await revalidateNeteaseSession();
  expect(clear).not.toHaveBeenCalled();
  await revalidateNeteaseSession();
  expect(clear).toHaveBeenCalledTimes(1);
});
test('stale status cannot log out a new account', async () => {
  current.mockResolvedValueOnce({ cookies: { MUSIC_U: 'old' } });
  fetchProfile.mockResolvedValueOnce({ data: { account: null } });
  await revalidateNeteaseSession();
  expect(clear).not.toHaveBeenCalled();
});
