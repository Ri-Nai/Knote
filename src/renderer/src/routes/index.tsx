import Preloader from '@renderer/components/Preloader/Preloader';
import { settingsQuery } from '@renderer/queries/settings';
import { createFileRoute, Navigate } from '@tanstack/react-router';

import { queryClient } from '..';
import { store } from '../store/store';

const startPages = {
  Folders: '/main-player/folders',
  Home: '/main-player/home',
  Search: '/main-player/search',
  Songs: '/main-player/songs',
  Playlists: '/main-player/playlists',
  Artists: '/main-player/artists',
  Albums: '/main-player/albums',
  Genres: '/main-player/genres'
} as const;

export const Route = createFileRoute('/')({
  component: RouteComponent,
  pendingComponent: () => <Preloader />,
  loader: () => queryClient.ensureQueryData(settingsQuery.all),
  pendingMs: 120,
  pendingMinMs: 0
});

function RouteComponent() {
  const page = store.state.localStorage.preferences.defaultPageOnStartUp;
  const to = Object.hasOwn(startPages, page)
    ? startPages[page as keyof typeof startPages]
    : startPages.Home;
  return <Navigate replace to={to} />;
}
