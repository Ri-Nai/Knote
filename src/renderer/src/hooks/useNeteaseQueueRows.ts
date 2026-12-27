import { isNeteaseSongId, tryDecodeNeteaseSongId } from '@common/netease';
import type { NeteaseSongSummary } from '@common/netease';
import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';

import { neteaseQuery } from '../queries/netease';
import { songQuery } from '../queries/songs';

export type QueueRowData =
  | { kind: 'local'; song: SongData }
  | { kind: 'netease'; summary: NeteaseSongSummary }
  | { kind: 'missing'; songId: number };

// The virtual list, drag indices and player cursor must always have the same cardinality.
export function joinQueueRows(
  ids: number[],
  local: SongData[],
  online: NeteaseSongSummary[]
): QueueRowData[] {
  const localById = new Map(local.map((song) => [song.songId, song]));
  const onlineById = new Map(online.map((song) => [song.songId, song]));
  return ids.map((songId) => {
    const summary = onlineById.get(songId);
    if (summary) return { kind: 'netease', summary };
    const song = localById.get(songId);
    return song ? { kind: 'local', song } : { kind: 'missing', songId };
  });
}

export const movedPosition = (current: number, from: number, to: number) => {
  if (current === from) return to;
  if (from < current && current <= to) return current - 1;
  if (to <= current && current < from) return current + 1;
  return current;
};

export function useNeteaseQueueRows(currentQueue: number[]) {
  const localIds = useMemo(
    () => [...new Set(currentQueue.filter((id) => !isNeteaseSongId(id)))],
    [currentQueue]
  );
  const onlineIds = useMemo(
    () => [
      ...new Set(currentQueue.filter(isNeteaseSongId).map((id) => tryDecodeNeteaseSongId(id)!))
    ],
    [currentQueue]
  );
  const local = useQuery({ ...songQuery.queue(localIds), enabled: localIds.length > 0 });
  const online = useQuery({
    ...neteaseQuery.songSummaries(onlineIds),
    enabled: onlineIds.length > 0,
    retry: false
  });
  const rows = useMemo(
    () => joinQueueRows(currentQueue, local.data ?? [], online.data ?? []),
    [currentQueue, local.data, online.data]
  );
  return {
    rows,
    pending: local.isFetching || online.isFetching,
    incomplete: rows.some((row) => row.kind === 'missing'),
    retry: () => {
      if (localIds.length) void local.refetch();
      if (onlineIds.length) void online.refetch();
    }
  };
}
