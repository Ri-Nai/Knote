import { store } from '@renderer/store/store';
import { linkOptions } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import { Fragment, memo, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import ErrorBoundary from '../ErrorBoundary';
import SideBarItem from './SideBarItem';

/** A pure-visual divider row between route groups; rendered as an `<hr>` between the items. */
interface SidebarSeparator {
  id: string;
  separator: true;
}

const Sidebar = memo(() => {
  const bodyBackgroundImage = useStore(store, (state) => state.bodyBackgroundImage);
  // const currentlyActivePage = useStore(store, (state) => state.currentlyActivePage);

  const { t } = useTranslation();

  const mac = window.api.properties.platform === 'darwin';
  const linkData = useMemo(
    () => [
      ...linkOptions([
        {
          to: '/main-player/home',
          id: 'Home',
          parentClassName: 'home',
          icon: 'home',
          content: t('sideBar.home'),
          isActive: true
        },
        {
          to: '/main-player/songs',
          id: 'Songs',
          parentClassName: 'songs',
          icon: 'music_note',
          content: t('common.song_other'),
          isActive: false
        },
        {
          to: '/main-player/playlists',
          id: 'Playlists',
          parentClassName: 'playlists',
          icon: 'queue_music',
          content: t('common.playlist_other'),
          isActive: false
        },
        {
          to: '/main-player/folders',
          id: 'Folders',
          parentClassName: 'folders',
          icon: 'folder',
          content: t('common.folder_other'),
          isActive: false
        },
        {
          to: '/main-player/artists',
          id: 'Artists',
          parentClassName: 'artists',
          icon: 'people',
          content: t('common.artist_other'),
          isActive: false
        },
        {
          to: '/main-player/albums',
          id: 'Albums',
          parentClassName: 'albums',
          icon: 'album',
          content: t('common.album_other'),
          isActive: false
        },
        {
          to: '/main-player/genres',
          id: 'Genres',
          parentClassName: 'genres',
          icon: 'track_changes',
          content: t('common.genre_other'),
          isActive: false
        }
      ]),
      // Separates the local-library routes from the NetEase ones.
      { id: 'NeteaseSeparator', separator: true } as SidebarSeparator,
      ...linkOptions([
        {
          to: '/main-player/netease/playlists',
          id: 'NeteaseMyPlaylists',
          parentClassName: 'netease-my-playlists',
          icon: 'public',
          content: t('sideBar.neteaseMyPlaylists'),
          isActive: false
        },
        {
          to: '/main-player/netease/liked',
          id: 'NeteaseLiked',
          parentClassName: 'netease-liked',
          icon: 'favorite',
          content: t('sideBar.neteaseLiked'),
          isActive: false
        },
        {
          to: '/main-player/netease/toplists',
          id: 'NeteaseToplists',
          parentClassName: 'netease-toplists',
          icon: 'leaderboard',
          content: t('sideBar.neteaseToplists'),
          isActive: false
        }
      ]),
      ...linkOptions([
        {
          to: '/main-player/settings',
          id: 'Settings',
          parentClassName: 'settings',
          icon: 'settings',
          content: t('settingsPage.settings'),
          isActive: false
        }
      ])
    ],
    [t]
  );

  const sideBarItems = linkData.map((link) =>
    'to' in link ? (
      <Fragment key={link.id}>
        {mac && link.id === 'Songs' && (
          <span className="mac-section-label">{t('sideBar.library')}</span>
        )}
        <SideBarItem
          to={link.to}
          parentClassName={link.parentClassName}
          icon={link.icon}
          content={link.content}
        />
      </Fragment>
    ) : mac ? (
      <span key={link.id} className="mac-section-label">
        {t('netease.sectionName')}
      </span>
    ) : (
      // Separator entry. Same rule as the context menu's separator; centred like the
      // items' 95% width. Not a link, so it takes no focus and announces nothing.
      <hr
        key={link.id}
        aria-hidden
        className="my-3 h-px w-[88%] shrink-0 self-center border-0 bg-black/10 dark:bg-white/10"
      />
    )
  );

  return (
    <nav
      id="player-sidebar"
      className={`side-bar relative z-20 order-1 !h-full w-[clamp(14rem,16vw,17rem)] shrink-0 border-r border-black/5 transition-[width] dark:border-white/5 ${
        bodyBackgroundImage
          ? 'bg-side-bar-background/50 dark:bg-dark-background-color-2/50 backdrop-blur-md'
          : 'bg-side-bar-background/45 dark:bg-dark-background-color-2/45'
      } lg:hover:bg-side-bar-background lg:dark:hover:bg-dark-background-color-2 lg:focus-within:bg-side-bar-background lg:dark:focus-within:bg-dark-background-color-2 lg:absolute lg:w-14 lg:focus-within:w-60 lg:hover:w-60 lg:hover:shadow-xl`}
    >
      <ErrorBoundary>
        <div className="sidebar-list relative flex h-full! flex-col gap-1 overflow-x-hidden px-3 pt-4 pb-3 lg:px-1">
          {mac ? (
            <>
              <div className="mac-sidebar-links">{sideBarItems.slice(0, -1)}</div>
              {sideBarItems.at(-1)}
            </>
          ) : (
            sideBarItems
          )}
        </div>
      </ErrorBoundary>
    </nav>
  );
});

Sidebar.displayName = 'Sidebar';
export default Sidebar;
