import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from '@tanstack/react-router';

import Button from '@renderer/components/Button';
import SecondaryContainer from '@renderer/components/SecondaryContainer';

/**
 * Home-page onboarding card for the AI lyrics analysis provider. Shown only while no provider
 * profile is configured at all — as soon as one is saved (anywhere), the card disappears; the
 * settings page owns everything beyond first setup.
 *
 * The button deep-links to Settings > Lyrics analysis via the section hash the settings page's
 * own navigation uses (`#lyrics-analysis-settings-container`).
 */
const LyricsAnalysisOnboardingCard = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  // `undefined` while loading so the card never flashes before the profile list arrives.
  const [hasProfiles, setHasProfiles] = useState<boolean | undefined>(undefined);

  useEffect(() => {
    let active = true;
    window.api.lyricsAnalysis
      .getProviderProfiles()
      .then((state) => {
        if (active) setHasProfiles(state.profiles.length > 0);
      })
      .catch(() => {
        if (active) setHasProfiles(undefined);
      });
    return () => {
      active = false;
    };
  }, []);

  if (hasProfiles !== false) return null;

  const setup = () => void navigate({ to: '/main-player/settings', hash: 'lyrics-analysis-settings-container' });
  if (window.api.properties.platform === 'darwin') {
    return (
      <div className="lyrics-analysis-onboarding-card" title={t('lyricsAnalysis.onboarding.description')}>
        <button type="button" onClick={setup}>
          <span aria-hidden className="mac-lyrics-icon material-icons-round-outlined">translate</span>
          {t('lyricsAnalysis.onboarding.title')}
          <span aria-hidden className="material-icons-round-outlined">chevron_right</span>
        </button>
      </div>
    );
  }

  return (
    <SecondaryContainer className="appear-from-bottom mt-4 h-fit max-h-full w-full pl-8 pr-5">
      <div className="lyrics-analysis-onboarding-card flex items-center justify-between gap-4 rounded-2xl bg-background-color-2/50 px-6 py-5 dark:bg-dark-background-color-2/50 sm:flex-col sm:items-start">
        <div className="flex min-w-0 items-center gap-4">
          <span className="material-icons-round-outlined text-font-color-highlight dark:text-dark-font-color-highlight text-4xl">
            translate
          </span>
          <div className="min-w-0">
            <p className="text-font-color dark:text-dark-font-color text-lg font-medium">
              {t('lyricsAnalysis.onboarding.title')}
            </p>
            <p className="text-font-color dark:text-dark-font-color mt-1 text-sm opacity-70">
              {t('lyricsAnalysis.onboarding.description')}
            </p>
          </div>
        </div>
        <Button
          className="mr-0! shrink-0 rounded-xl border border-current/15 dark:border-current/15"
          label={t('lyricsAnalysis.onboarding.setup')}
          iconName="arrow_forward"
          iconClassName="material-icons-round-outlined"
          clickHandler={setup}
        />
      </div>
    </SecondaryContainer>
  );
};

export default LyricsAnalysisOnboardingCard;
