import { store } from '@renderer/store/store';
import { useStore } from '@tanstack/react-store';
import { useContext, useState } from 'react';
import { useTranslation } from 'react-i18next';

import { AppUpdateContext } from '../contexts/AppUpdateContext';
import storage from '../utils/localStorage';
import Button from './Button';
import Checkbox from './Checkbox';

interface OpenLinkConfirmPromptProps {
  link: string;
  title?: string;
  buttonClassName?: string;
}

const OpenLinkConfirmPrompt = (props: OpenLinkConfirmPromptProps) => {
  const { title, link, buttonClassName } = props;
  const preferences = useStore(store, (state) => state.localStorage.preferences);
  const { changePromptMenuData } = useContext(AppUpdateContext);
  const { t } = useTranslation();

  const [checkboxState, setCheckboxState] = useState(
    preferences?.doNotVerifyWhenOpeningLinks ?? false
  );

  return (
    <div className="external-link-sheet">
      <div className="title-container mb-3 text-2xl font-semibold">
        {title || t('openLinkConfirmPrompt.openLink')}
      </div>
      <p>{t('openLinkConfirmPrompt.destination')}</p>
      <div className="link-address my-4 select-text wrap-anywhere">{link}</div>
      <Checkbox
        id="doNotVerifyWhenOpeningLinks"
        isChecked={checkboxState}
        checkedStateUpdateFunction={(state) => setCheckboxState(state)}
        labelContent={t('openLinkConfirmPrompt.doNotVerifyLink')}
      />
      <div className="buttons-container mt-6 flex justify-end">
        <Button
          label={t('common.cancel')}
          className={`cancel-link text-font-color-black hover:border-background-color-3 dark:text-font-color-white dark:hover:border-background-color-3 w-[10rem] py-3! ${buttonClassName}`}
          clickHandler={() => {
            changePromptMenuData(false);
          }}
        />
        <Button
          label={t('openLinkConfirmPrompt.openLink')}
          className={`open-link bg-background-color-3! text-font-color-black hover:border-background-color-3 dark:bg-dark-background-color-3! dark:text-font-color-black! dark:hover:border-background-color-3 w-[10rem] py-3! ${buttonClassName}`}
          clickHandler={() => {
            storage.preferences.setPreferences('doNotVerifyWhenOpeningLinks', checkboxState);
            window.api.settingsHelpers.openInBrowser(link);
            changePromptMenuData(false);
          }}
        />
      </div>
    </div>
  );
};

export default OpenLinkConfirmPrompt;
