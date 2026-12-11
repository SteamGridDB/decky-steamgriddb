import {
  afterPatch,
  fakeRenderComponent,
  findModuleByExport,
  Export,
  MenuItem,
  Navigation,
} from '@decky/ui';

import t from '../utils/i18n';
import { warnOnce } from '../utils/log';
import { findExportOrVar, fnSource, tryFind } from '../utils/steamInternals';

/*
  Steam's game context menu is a class component with these methods on both the old webpack client and the
  ES-module client (SteamOS 3.10 previews, Dec 2026). The class is mobx-observed, so its `render` only runs through
  the prototype on the first render; `BuildManageSubmenu` is called from inside every render, which makes it a
  reliable hook. Its result ("Manage ›") is a top-level sibling of "Properties...", so an item returned next to it
  lands in the main menu, not in the Manage submenu.
*/
const isLibraryContextMenu = (value: any): boolean =>
  typeof value?.prototype?.GetTargetApps === 'function' &&
  typeof value?.prototype?.GetPrimaryActionMenuItem === 'function' &&
  typeof value?.prototype?.BuildManageSubmenu === 'function';

// Webpack Steam: an exported wrapper (`navigator:` prop) renders the unexported menu class.
const findWebpackLibraryContextMenu = (): any => {
  const module = findModuleByExport((e: Export) => fnSource(e).includes('().LibraryContextMenu'));
  const wrapper = Object.values(module ?? {}).find((sibling) => fnSource(sibling).includes('navigator:'));
  if (typeof wrapper !== 'function') return undefined;
  return fakeRenderComponent(wrapper as any)?.type;
};

export const findLibraryContextMenu = (): any => {
  // ES-module Steam keeps the class in module scope (found via @decky/ui 5 findVar); older clients may export it.
  const direct = findExportOrVar(isLibraryContextMenu);
  if (direct) return direct;
  const wrapped = tryFind(findWebpackLibraryContextMenu);
  return isLibraryContextMenu(wrapped) ? wrapped : undefined;
};

/**
 * Adds "Change Artwork..." to the game context menu, right after "Manage ›" (before "Properties...").
 * Never throws: if Steam's menu can't be found the plugin keeps working without the menu entry.
 * @returns A patch to remove when the plugin dismounts.
 */
const contextMenuPatch = (): { unpatch: () => void } => {
  try {
    const LibraryContextMenu = findLibraryContextMenu();
    if (!LibraryContextMenu) throw new Error('Steam\'s game context menu was not found');

    return afterPatch(LibraryContextMenu.prototype, 'BuildManageSubmenu', ([apps]: any[], submenu: any) => {
      try {
        // only for a single game, like Steam's own "Properties..."
        if (!Array.isArray(apps) || apps.length !== 1) return submenu;
        const appid = apps[0]?.appid;
        if (!Number.isSafeInteger(appid) || appid <= 0) return submenu;
        return (
          <>
            {submenu}
            <MenuItem
              key="sgdb-change-artwork"
              onSelected={() => {
                Navigation.Navigate(`/steamgriddb/${appid}`);
              }}
            >
              {t('ACTION_CHANGE_ARTWORK', 'Change Artwork...')}
            </MenuItem>
          </>
        );
      } catch (err) {
        warnOnce('contextMenuPatch:render', 'Could not add "Change Artwork..." to the context menu', err);
        return submenu;
      }
    });
  } catch (err) {
    // A Steam update should disable this entry point, not the whole plugin.
    warnOnce('contextMenuPatch', 'Could not patch the game context menu, "Change Artwork..." is unavailable', err);
    return { unpatch: () => undefined };
  }
};

export default contextMenuPatch;
