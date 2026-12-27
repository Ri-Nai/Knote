/* eslint-disable jsx-a11y/no-autofocus */
import { DialogTitle } from '@headlessui/react';
import { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { LYRICS_ANALYSIS_DEFAULT_MODEL_ID } from '../../../../common/lyricsAnalysis';
import { normalizeLyricsProviderURL } from '../../../../common/lyricsProviderURL';
import { AppUpdateContext } from '../../contexts/AppUpdateContext';
import Button from '../Button';

/** A saved provider with its key field left blank; blank means "keep the stored key". */
export type ProviderDraft = {
  id?: string;
  name: string;
  baseURL: string;
  modelId: string;
  apiKey: string;
};

const emptyDraft: ProviderDraft = {
  name: '',
  baseURL: '',
  modelId: LYRICS_ANALYSIS_DEFAULT_MODEL_ID,
  apiKey: ''
};

type LyricsAnalysisProviderPromptProps = {
  profile?: LyricsAnalysisProviderProfile;
  onSaved: (state: LyricsAnalysisProviderProfilesState) => void;
};

/**
 * The create/edit form of a lyrics analysis provider, shown inside the prompt menu like the other
 * settings dialogs (new playlist, add music folders…).
 */
const LyricsAnalysisProviderPrompt = (props: LyricsAnalysisProviderPromptProps) => {
  const { profile, onSaved } = props;
  const { addNewNotifications, changePromptMenuData } = useContext(AppUpdateContext);
  const { t } = useTranslation();

  const [draft, setDraft] = useState<ProviderDraft>(
    profile
      ? {
          id: profile.id,
          name: profile.name,
          baseURL: profile.baseURL,
          modelId: profile.modelId || LYRICS_ANALYSIS_DEFAULT_MODEL_ID,
          // An untouched key field means "keep whatever is already stored".
          apiKey: ''
        }
      : emptyDraft
  );
  const [isSaving, setIsSaving] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<LyricsAnalysisProviderTestResult>();

  const deepSeek = /^https:\/\/api\.deepseek\.com(?:\/v1)?\/?$/i.test(draft.baseURL.trim());
  const endpoint = normalizeLyricsProviderURL(draft.baseURL);
  const invalidURL = !!draft.baseURL.trim() && !endpoint;
  const needsNewKey =
    profile?.hasApiKey &&
    normalizeLyricsProviderURL(profile.baseURL) !== endpoint &&
    !draft.apiKey.trim();
  const disabled = isSaving || isTesting || !endpoint || !!needsNewKey;

  const notify = (content: string, iconName = 'done') =>
    addNewNotifications([
      {
        id: `lyricsAnalysisProvider-${Date.now()}`,
        content,
        iconName,
        iconClassName: 'material-icons-round-outlined',
        duration: 4000
      }
    ]);

  const saveProfile = async () => {
    if (disabled) return;

    setIsSaving(true);

    try {
      const state = await window.api.lyricsAnalysis.saveProviderProfile({
        id: draft.id,
        name: draft.name,
        baseURL: draft.baseURL,
        modelId: draft.modelId,
        // An untouched key field means "keep whatever is already stored".
        apiKey: draft.apiKey.trim().length > 0 ? draft.apiKey : undefined
      });

      onSaved(state);
      changePromptMenuData(false);
      notify(t('lyricsAnalysis.settings.profileSaved'));
    } catch (error) {
      notify(
        t(
          String(error).includes('SECURE_STORAGE_UNAVAILABLE')
            ? 'lyricsAnalysis.settings.secureStorageUnavailable'
            : 'lyricsAnalysis.settings.profileSaveFailed'
        ),
        'error'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const testConnection = async () => {
    if (disabled) return;
    setIsTesting(true);
    setTestResult(undefined);

    try {
      const result = await window.api.lyricsAnalysis.testProvider({
        // Testing a profile that is not active must use that profile's own saved key.
        profileId: draft.id,
        baseURL: draft.baseURL,
        modelId: draft.modelId,
        apiKey: draft.apiKey.trim().length > 0 ? draft.apiKey : undefined
      });
      setTestResult(result);
    } catch (error) {
      setTestResult({
        ok: false,
        message: error instanceof Error ? error.message : String(error),
        latencyMs: 0,
        errorCode: 'unknown'
      });
    } finally {
      setIsTesting(false);
    }
  };

  const limited = testResult?.statusCode === 429;
  const limitHint =
    testResult?.limitReason === 'quota'
      ? t('lyricsAnalysis.settings.quotaHint')
      : testResult?.limitReason === 'rate'
        ? t('lyricsAnalysis.settings.rateHint')
        : t('lyricsAnalysis.settings.limitHint');

  const fields = [
    {
      key: 'name',
      id: 'lyrics-analysis-profile-name',
      type: 'text',
      label: t('lyricsAnalysis.settings.name'),
      placeholder: t('lyricsAnalysis.settings.namePlaceholder'),
      hint: t('lyricsAnalysis.settings.nameHint')
    },
    {
      key: 'baseURL',
      id: 'lyrics-analysis-base-url',
      type: 'url',
      label: t('lyricsAnalysis.settings.baseURL'),
      placeholder: 'https://api.openai.com/v1',
      hint: t(
        invalidURL ? 'lyricsAnalysis.settings.badEndpoint' : 'lyricsAnalysis.settings.baseURLHint'
      )
    },
    {
      key: 'apiKey',
      id: 'lyrics-analysis-api-key',
      type: 'password',
      label: t('lyricsAnalysis.settings.apiKey'),
      placeholder:
        profile?.hasApiKey && !needsNewKey
          ? t('lyricsAnalysis.settings.apiKeyStoredPlaceholder')
          : 'sk-...',
      hint: needsNewKey
        ? t('lyricsAnalysis.settings.changedEndpoint')
        : profile?.hasApiKey
          ? t('lyricsAnalysis.settings.apiKeyStoredHint')
          : t('lyricsAnalysis.settings.apiKeyHint')
    },
    {
      key: 'modelId',
      id: 'lyrics-analysis-model-id',
      type: 'text',
      label: t('lyricsAnalysis.settings.modelId'),
      placeholder: LYRICS_ANALYSIS_DEFAULT_MODEL_ID,
      hint: deepSeek
        ? t('lyricsAnalysis.settings.deepSeekHint')
        : t('lyricsAnalysis.settings.modelIdHint')
    }
  ] as const;

  return (
    <>
      <DialogTitle className="mb-5 flex items-center gap-3 text-2xl font-semibold">
        <span
          aria-hidden
          className="material-icons-round-outlined bg-background-color-3/30 dark:bg-dark-background-color-3/15 text-font-color-highlight dark:text-dark-font-color-highlight grid size-10 place-items-center rounded-xl"
        >
          dns
        </span>
        {profile
          ? t('lyricsAnalysis.settings.editProfileTitle')
          : t('lyricsAnalysis.settings.newProfileTitle')}
      </DialogTitle>

      <fieldset disabled={isTesting || isSaving} className="grid min-w-0 gap-4">
        {!profile && (
          <div className="provider-presets flex items-center justify-center gap-2">
            <button
              type="button"
              aria-pressed={!deepSeek}
              onClick={() => {
                if (!deepSeek) return;
                setDraft(emptyDraft);
                setTestResult(undefined);
              }}
            >
              {t('lyricsAnalysis.settings.customProvider')}
            </button>
            <button
              type="button"
              aria-pressed={deepSeek}
              onClick={() => {
                if (deepSeek) return;
                setDraft({
                  name: 'DeepSeek',
                  baseURL: 'https://api.deepseek.com',
                  modelId: 'deepseek-flash',
                  apiKey: ''
                });
                setTestResult(undefined);
              }}
            >
              DeepSeek
            </button>
          </div>
        )}
        {fields.map(({ key, id, type, label, placeholder, hint }) => (
          <div key={key} className="provider-field min-w-0">
            <label htmlFor={id} className="text-base font-medium">
              {label}
            </label>
            <input
              id={id}
              type={type}
              aria-describedby={id + '-hint'}
              aria-invalid={key === 'baseURL' && invalidURL}
              placeholder={placeholder}
              value={draft[key]}
              autoFocus={key === 'name'}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => {
                const { value } = event.currentTarget;
                setTestResult(undefined);
                setDraft((previous) => ({
                  ...previous,
                  [key]: value,
                  // Never carry a newly typed credential to a different endpoint.
                  ...(key === 'baseURL' &&
                  previous.baseURL.trim() &&
                  normalizeLyricsProviderURL(previous.baseURL) !== normalizeLyricsProviderURL(value)
                    ? { apiKey: '' }
                    : {})
                }));
              }}
              onKeyDown={(event) => event.stopPropagation()}
            />
            <p id={id + '-hint'} className="mt-1 text-sm opacity-70">
              {hint}
            </p>
          </div>
        ))}
      </fieldset>

      {testResult && (
        <div
          role="status"
          className={`test-result mt-5 rounded-xl px-4 py-3 text-base ${
            testResult.ok
              ? 'bg-background-color-3/20 dark:bg-dark-background-color-3/10'
              : limited
                ? 'bg-amber-500/10 text-amber-900 dark:text-amber-200'
                : 'bg-rose-500/10 text-rose-900 dark:text-rose-200'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 font-medium">
            <span aria-hidden className="material-icons-round-outlined text-xl">
              {testResult.ok ? 'check_circle' : limited ? 'schedule' : 'error'}
            </span>
            {testResult.ok
              ? t('lyricsAnalysis.settings.testSucceeded')
              : limited
                ? t('lyricsAnalysis.settings.limitTitle')
                : t('lyricsAnalysis.settings.testFailed')}
            {testResult.statusCode && <span className="text-sm">HTTP {testResult.statusCode}</span>}
            <span className="ml-auto text-sm font-normal tabular-nums">
              {t('lyricsAnalysis.settings.latency', { ms: testResult.latencyMs })}
            </span>
          </div>
          {!testResult.ok && (
            <p className="mt-1 text-sm leading-relaxed wrap-anywhere">
              {limited ? limitHint : testResult.message}
              {limited && !!testResult.retryAfterMs && Number.isFinite(testResult.retryAfterMs) && (
                <>
                  {' '}
                  {t('lyricsAnalysis.settings.retryAfter', {
                    seconds: Math.ceil(testResult.retryAfterMs / 1000)
                  })}
                </>
              )}
            </p>
          )}
        </div>
      )}

      <div className="buttons-container mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-current/10 pt-5">
        <Button
          label={
            isTesting
              ? t('lyricsAnalysis.settings.testing')
              : t('lyricsAnalysis.settings.testConnection')
          }
          iconName={window.api.properties.platform === 'darwin' ? undefined : 'wifi_tethering'}
          iconClassName="material-icons-round-outlined mr-2!"
          isDisabled={disabled || (!draft.apiKey.trim() && !profile?.hasApiKey)}
          className="mr-auto rounded-lg border-transparent bg-transparent text-base dark:border-transparent dark:bg-transparent"
          clickHandler={() => void testConnection()}
        />
        <Button
          label={t('common.cancel')}
          className="mr-0 rounded-lg border border-current/15 px-6 py-3 text-base dark:border-current/15"
          clickHandler={() => changePromptMenuData(false)}
        />
        <Button
          label={t('lyricsAnalysis.settings.save')}
          isDisabled={disabled}
          className={
            window.api.properties.platform === 'darwin'
              ? 'mr-0'
              : 'bg-font-color-highlight! text-font-color-white! dark:bg-dark-background-color-3! dark:text-font-color-black! mr-0 rounded-lg border-0 px-7 py-3 text-base font-medium hover:brightness-95'
          }
          clickHandler={() => void saveProfile()}
        />
      </div>
    </>
  );
};

export default LyricsAnalysisProviderPrompt;
