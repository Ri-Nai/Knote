import { useLocation, useRouter } from '@tanstack/react-router';
import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';

import SidebarTopBar from '../SidebarTopBar/SidebarTopBar';
import NetworkIndicator from './indicators/NetworkIndicator';
import NewUpdateIndicator from './indicators/NewUpdateIndicator';

interface Props {
  sidebarVisible: boolean;
  onToggle: () => void;
}

export default function MacToolbar({ sidebarVisible, onToggle }: Props) {
  const { t } = useTranslation();
  const { history } = useRouter();
  const location = useLocation();
  useEffect(() => {
    function find(event: KeyboardEvent) {
      if (
        !event.metaKey ||
        event.shiftKey ||
        event.altKey ||
        event.key.toLowerCase() !== 'f' ||
        document.querySelector('[role="dialog"]')
      )
        return;
      const field =
        document.querySelector<HTMLInputElement>('.collection-find input') ??
        document.querySelector<HTMLInputElement>('.netease-search-page input, .mac-toolbar input');
      if (!field) return;
      event.preventDefault();
      event.stopPropagation();
      field.focus();
      field.select();
    }
    window.addEventListener('keydown', find, true);
    return () => window.removeEventListener('keydown', find, true);
  }, []);
  const position = location.state.__TSR_index;
  return (
    <header id="title-bar" className="mac-toolbar">
      <button
        type="button"
        aria-expanded={sidebarVisible}
        aria-controls="player-sidebar"
        title={t('sideBar.toggle')}
        aria-label={t('sideBar.toggle')}
        onClick={onToggle}
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 22 22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          aria-hidden
        >
          <rect x="1.8" y="3.5" width="18.4" height="15" rx="3.2" />
          <path d="M8 4v14M4.4 7h1M4.4 10h1M4.4 13h1" strokeLinecap="round" />
        </svg>
      </button>
      <div className="mac-history">
        <button
          type="button"
          aria-label={t('titleBar.goBack')}
          title={t('titleBar.goBack')}
          disabled={!history.canGoBack()}
          onClick={() => history.back()}
        >
          <span aria-hidden className="material-icons-round">
            chevron_left
          </span>
        </button>
        <button
          type="button"
          aria-label={t('titleBar.goForward')}
          title={t('titleBar.goForward')}
          disabled={position >= history.length - 1}
          onClick={() => history.forward()}
        >
          <span aria-hidden className="material-icons-round">
            chevron_right
          </span>
        </button>
      </div>
      <span
        className="mac-app-title"
        title={import.meta.env.MODE === 'preview' ? 'Knote Preview' : 'Knote'}
      >
        {t('common.appName')}
      </span>
      <NewUpdateIndicator />
      <NetworkIndicator />
      <SidebarTopBar />
    </header>
  );
}
