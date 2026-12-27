import { useContext } from 'react';

import { AppUpdateContext } from '../../contexts/AppUpdateContext';

const ContextMenuItem = (props: ContextMenuItem) => {
  const { updateContextMenuData } = useContext(AppUpdateContext);
  return (
    <button
      type="button"
      role="menuitem"
      tabIndex={-1}
      disabled={props.isDisabled || !props.handlerFunction}
      className={`menu-item w-full text-left ${
        props.class || ''
      } text-font-color-black hover:bg-context-menu-list-hover/75 dark:text-font-color-white dark:hover:bg-dark-context-menu-list-hover/25 flex cursor-pointer flex-row items-center px-4 py-1 text-sm font-light`}
      onClick={() => {
        if (!props.isContextMenuItemSeperator && props.handlerFunction) {
          props.handlerFunction();
          updateContextMenuData(false, []);
        }
      }}
    >
      {props.iconName && (
        <span aria-hidden className={`material-icons-round icon mr-4 text-lg ${props.iconClassName}`}>
          {props.iconName}
        </span>
      )}{' '}
      {props.label}
    </button>
  );
};

ContextMenuItem.displayName = 'ContextMenuItem';
export default ContextMenuItem;
