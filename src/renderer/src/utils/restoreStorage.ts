import addMissingPropsToAnObject from './addMissingPropsToAnObject';

export function restoreStorage(template: LocalStorage, data: unknown): LocalStorage {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('Invalid player preferences');
  }
  const restored = addMissingPropsToAnObject(template, data as Partial<LocalStorage>);
  const { queue } = restored;
  const ids = queue.songIds.filter((id) => Number.isSafeInteger(id) && id !== 0);
  if (ids.length !== queue.songIds.length) {
    queue.songIds = ids;
    delete queue.queueBeforeShuffle;
  }
  if (!Number.isInteger(queue.position) || queue.position < 0 || queue.position >= ids.length) {
    queue.position = 0;
  }
  return restored;
}
