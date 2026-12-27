import { useRouter } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';

export default function QueryStatus({ failed, retry }: { failed: boolean; retry: () => void }) {
  const { t } = useTranslation();
  return (
    <div role="status" className="query-status flex items-center justify-center gap-3 py-6">
      {failed ? (
        <>
          {t('common.loadFailed')}
          <button type="button" className="underline" onClick={retry}>
            {t('common.tryAgain')}
          </button>
        </>
      ) : (
        <>
          <span aria-hidden className="material-icons-round-outlined animate-spin">
            progress_activity
          </span>
          {t('common.loadingData')}
        </>
      )}
    </div>
  );
}

// Keep the sidebar and player available while the user retries a failed collection.
export function CollectionLoadError() {
  const router = useRouter();
  return <QueryStatus failed retry={() => void router.invalidate()} />;
}
