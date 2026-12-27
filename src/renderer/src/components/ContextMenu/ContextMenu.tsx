import { dispatch, store } from '@renderer/store/store';
import { useStore } from '@tanstack/react-store';
import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';

import ContextMenuDataItem from './ContextMenuDataItem';
import ContextMenuItem from './ContextMenuItem';

const ContextMenu = memo(() => {
  const contextMenuData = useStore(store, (state) => state.contextMenuData);

  const { isVisible, menuItems, data } = contextMenuData;

  const contextMenuRef = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const [dimensions, setDimensions] = useState({ left: 0, top: 0, transformOrigin: 'top left' });

  useLayoutEffect(() => {
    const menu = contextMenuRef.current;
    if (!isVisible || !menu) return;
    const { pageX, pageY } = contextMenuData;
    const position = () => {
      const width = menu.offsetWidth;
      const height = menu.offsetHeight;
      const flipX = pageX + width > window.innerWidth - 6;
      const flipY = pageY + height > window.innerHeight - 6;
      setDimensions({
        left: Math.max(6, Math.min(pageX - (flipX ? width : 0), window.innerWidth - width - 6)),
        top: Math.max(6, Math.min(pageY - (flipY ? height : 0), window.innerHeight - height - 6)),
        transformOrigin: `${flipY ? 'bottom' : 'top'} ${flipX ? 'right' : 'left'}`
      });
    };
    position();
    if (document.activeElement instanceof HTMLElement && !menu.contains(document.activeElement)) {
      opener.current = document.activeElement;
    }
    menu.scrollTop = 0;
    menu.querySelector<HTMLElement>('[role=menuitem]:enabled')?.focus({ preventScroll: true });
    window.addEventListener('resize', position);
    return () => window.removeEventListener('resize', position);
  }, [contextMenuData, isVisible]);

  const contextMenuItems = useMemo(
    () =>
      menuItems
        .filter((menuItem) => !menuItem.isDisabled)
        .map((menuItem, index) => {
          if (menuItem.isContextMenuItemSeperator)
            return (
              <div
                key={index}
                role="separator"
                className="context-menu-item-seperator float-right my-2 h-[1px] w-[95%] bg-[hsla(0deg,0%,57%,0.5)]"
              />
            );
          return (
            <ContextMenuItem
              key={index}
              label={menuItem.label}
              iconName={menuItem.iconName}
              iconClassName={menuItem.iconClassName}
              handlerFunction={menuItem.handlerFunction}
            />
          );
        }),
    [menuItems]
  );
  if (!isVisible) return null;
  return (
    <div
      className="context-menu bg-context-menu-background/95 text-font-color-black dark:bg-dark-context-menu-background/95 dark:text-font-color-white absolute z-50 h-fit w-fit min-w-[15rem] overflow-y-auto rounded-lg py-1 shadow-xl"
      style={{ ...dimensions, maxHeight: 'calc(100vh - 12px)', maxWidth: 'calc(100vw - 12px)' }}
      ref={contextMenuRef}
      onKeyDown={(event) => {
        event.stopPropagation();
        const { key } = event;
        if (key === 'Escape' || key === 'Tab') {
          if (key === 'Escape') event.preventDefault();
          dispatch({ type: 'CONTEXT_MENU_VISIBILITY_CHANGE', data: false });
          opener.current?.focus({ preventScroll: true });
          return;
        }
        if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(key)) return;
        event.preventDefault();
        const items = Array.from(
          event.currentTarget.querySelectorAll<HTMLElement>('[role=menuitem]:enabled')
        );
        const index = items.findIndex((item) => item === document.activeElement);
        const next =
          key === 'Home'
            ? 0
            : key === 'End'
              ? items.length - 1
              : (index + (key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items[next]?.focus({ preventScroll: true });
        items[next]?.scrollIntoView({ block: 'nearest' });
      }}
      role="menu"
    >
      {data && <ContextMenuDataItem data={data} />}
      {contextMenuItems}
    </div>
  );
});

ContextMenu.displayName = 'ContextMenu';
export default ContextMenu;
