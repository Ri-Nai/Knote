import { isNeteaseSongId } from '@common/netease';
import { store } from '@renderer/store/store';
import { useStore } from '@tanstack/react-store';
import { useContext } from 'react';
import { useTranslation } from 'react-i18next';

import { AppUpdateContext } from '../../contexts/AppUpdateContext';
import Button from '../Button';

export default function FavoriteControl() {
  const { isAFavorite, isKnownSource, songId } = useStore(store, (state) => state.currentSongData);
  const { toggleIsFavorite } = useContext(AppUpdateContext);
  const isLikeSupported = isKnownSource || isNeteaseSongId(songId);
  const { t } = useTranslation();
  return (
    <Button
      className={`like-btn after:bg-font-color-highlight dark:after:bg-dark-font-color-highlight !mr-0 !rounded-none !border-0 bg-transparent !p-0 outline-offset-1 after:absolute after:h-1 after:w-1 after:translate-y-4 after:rounded-full after:opacity-0 after:transition-opacity hover:bg-transparent focus-visible:!outline dark:bg-transparent dark:hover:bg-transparent ${
        isAFavorite && 'active after:opacity-100'
      }`}
      tooltipLabel={isLikeSupported ? t('player.likeDislike') : t('player.likeDislikeDisabled')}
      iconName="favorite"
      pressed={!!isAFavorite}
      isDisabled={!isLikeSupported}
      iconClassName={`${
        isAFavorite
          ? 'material-icons-round text-font-color-highlight! dark:text-dark-font-color-highlight! opacity-100!'
          : 'material-icons-round-outlined'
      } icon cursor-pointer !text-2xl leading-none text-font-color-black opacity-60 transition-opacity hover:opacity-80 dark:text-font-color-white`}
      clickHandler={(e) => {
        e.stopPropagation();
        if (isLikeSupported) toggleIsFavorite(!isAFavorite);
      }}
    />
  );
}
