import Img from '@renderer/components/Img';
import NavLink from '@renderer/components/NavLink';
import { AppUpdateContext } from '@renderer/contexts/AppUpdateContext';
import { useContext, useMemo } from 'react';
import { useTranslation } from 'react-i18next';

interface SpecialPlaylistCardProps {
  playlistId: number;
  label: string;
  artworkPath: string;
  to: string;
  className?: string;
}

export default function SpecialPlaylistCard({
  playlistId,
  label,
  artworkPath,
  to,
  className = ''
}: SpecialPlaylistCardProps) {
  const { updateContextMenuData } = useContext(AppUpdateContext);
  const { t } = useTranslation();

  const contextMenus: ContextMenuItem[] = useMemo(
    () => [
      {
        label: t('playlist.exportPlaylist'),
        iconName: 'upload',
        handlerFunction: () => window.api.playlistsData.exportPlaylist(playlistId)
      }
    ],
    [playlistId, t]
  );

  const contextMenuItemData: ContextMenuAdditionalData = useMemo(
    () => ({
      title: label,
      artworkPath
    }),
    [label, artworkPath]
  );

  const background =
    window.api.properties.platform === 'darwin'
      ? ''
      : 'bg-background-color-2/70 hover:bg-background-color-2! dark:bg-dark-background-color-2/70 dark:hover:bg-dark-background-color-2!';
  return (
    <NavLink
      to={to}
      className={`${background} text-font-color dark:text-dark-font-color relative isolate flex h-24 w-full min-w-0 items-center gap-4 overflow-hidden rounded-2xl px-3 py-3 ${className}`}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        updateContextMenuData(true, contextMenus, e.pageX, e.pageY, contextMenuItemData);
      }}
    >
      {window.api.properties.platform !== 'darwin' && (
        <Img
          src={artworkPath}
          className="absolute! -left-10 -z-10 w-48 blur-3xl brightness-75"
          enableImgFadeIns={false}
        />
      )}
      <Img src={artworkPath} className="aspect-square h-full w-auto rounded-xl shadow-sm" />
      <span className="truncate text-lg font-semibold">{label}</span>
      <span aria-hidden className="material-icons-round-outlined mr-2 ml-auto text-2xl opacity-60">
        chevron_right
      </span>
    </NavLink>
  );
}
