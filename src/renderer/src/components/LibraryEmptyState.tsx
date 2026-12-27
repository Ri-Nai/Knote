import { AppUpdateContext } from '@renderer/contexts/AppUpdateContext';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { lazy, useContext, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import Button from './Button';
import MainContainer from './MainContainer';
import MacSidebarIcon from './Sidebar/MacSidebarIcon';

const AddMusicFoldersPrompt = lazy(() => import('./MusicFoldersPage/AddMusicFoldersPrompt'));

interface Props {
  title: string;
  icon: string;
  message?: string;
  hint?: string;
  children?: ReactNode;
  clearFilter?: () => void;
}

export default function LibraryEmptyState({
  title,
  icon,
  message,
  hint,
  children,
  clearFilter
}: Props) {
  const { t } = useTranslation();
  const { changePromptMenuData } = useContext(AppUpdateContext);
  const queries = useQueryClient();
  const navigate = useNavigate();
  const addFolder = () =>
    changePromptMenuData(
      true,
      <AddMusicFoldersPrompt onSuccess={() => void queries.invalidateQueries({ type: 'active' })} />
    );

  return (
    <MainContainer className="library-empty">
      <h1 className="title-container text-3xl">{title}</h1>
      <section>
        <MacSidebarIcon name={icon} />
        <h2>
          {clearFilter
            ? t('common.noFilterMatches')
            : (message ?? t('common.libraryEmpty', { title }))}
        </h2>
        <p>
          {clearFilter
            ? t('common.filterHint')
            : (hint ?? t(message ? 'common.queueHint' : 'common.libraryHint'))}
        </p>
        <div className="empty-actions">
          {clearFilter ? (
            <Button label={t('common.resetFilter')} clickHandler={clearFilter} />
          ) : (
            (children ??
            (message ? (
              <Button
                label={t('common.browseMusic')}
                clickHandler={() => navigate({ to: '/main-player/home' })}
              />
            ) : (
              <Button label={t('foldersPage.addFolder')} clickHandler={addFolder} />
            )))
          )}
        </div>
      </section>
    </MainContainer>
  );
}
