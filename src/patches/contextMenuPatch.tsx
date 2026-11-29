import {
  afterPatch,
  fakeRenderComponent,
  findInReactTree,
  findModuleByExport,
  findModuleExport,
  MenuItem,
  Navigation,
  Patch,
  findInTree,
} from '@decky/ui';
import { FC } from 'react';

import t from '../utils/i18n';
import log from '../utils/log';

// Always add before "Properties..."
const spliceArtworkItem = (children: any[], appid: number) => {
  children.find((x: any) => x?.key === 'properties');
  const propertiesMenuItemIdx = children.findIndex((item) =>
    findInReactTree(item, (x) => x?.onSelected && x.onSelected.toString().includes('AppProperties'))
  );
  // Submenus (e.g. "Manage") have no "Properties...", so leave them alone.
  if (propertiesMenuItemIdx === -1) return;
  children.splice(propertiesMenuItemIdx, 0, (
    <MenuItem
      key="sgdb-change-artwork"
      onSelected={() => {
        Navigation.Navigate(`/steamgriddb/${appid}`);
      }}
    >
      {t('ACTION_CHANGE_ARTWORK', 'Change Artwork...')}
    </MenuItem>
  ));
};

// Check if correct menu by looking at the code of the onSelected function
// Should be enough to ignore the screenshots and other menus.
const isOpeningAppContextMenu = (items: any[]) => {
  if (!items?.length) {
    return false;
  }
  return !!findInReactTree(items, (x) => x?.props?.onSelected && x?.props?.onSelected.toString().includes('launchSource'));
};

const handleItemDupes = (items: any[]) => {
  const sgdbIdx = items.findIndex((x: any) => x?.key === 'sgdb-change-artwork');
  if (sgdbIdx != -1) items.splice(sgdbIdx, 1);
};

const patchMenuItems = (menuItems: any[], appid: number) => {
  let updatedAppid: number = appid;
  // find the first menu component that has the correct appid, sometimes the one passed is cached from another context menu
  const parentOverview = menuItems.find((x: any) => x?._owner?.pendingProps?.overview?.appid &&
    x._owner.pendingProps.overview.appid !== appid
  );
  // if found then use that appid
  if (parentOverview) {
    updatedAppid = parentOverview._owner.pendingProps.overview.appid;
  }
  // Oct 2025 client
  if (updatedAppid === appid) {
    const foundApp = findInTree(menuItems, (x) => x?.app?.appid, { walkable: ['props', 'children'] });
    if (foundApp) {
      updatedAppid = foundApp.app.appid;
    }
  }
  spliceArtworkItem(menuItems, updatedAppid);
};

/**
 * Patches the game context menu.
 * @param LibraryContextMenu The game context menu.
 * @returns A patch to remove when the plugin dismounts.
 */
const contextMenuPatch = (LibraryContextMenu: any) => {
  if (typeof LibraryContextMenu?.prototype?.render !== 'function') {
    console.warn('[SteamGridDB] Library context menu unavailable; skipping menu patch');
    return;
  }

  const patches: {
    outer?: Patch,
    inner?: Patch,
    unpatch: () => void;
  } = { unpatch: () => {return null;} };
  patches.outer = afterPatch(LibraryContextMenu.prototype, 'render', (_: Record<string, unknown>[], component: any) => {
    log(component);
    let appid: number = 1018880;
    if (component._owner) {
      appid = component._owner.pendingProps.overview.appid;
    } else {
      // Oct 2025 client
      const foundApp = findInTree(component.props.children, (x) => x?.app?.appid, { walkable: ['props', 'children'] });
      if (foundApp) {
        appid = foundApp.app.appid;
      }
    }

    if (!patches.inner) {
      patches.inner = afterPatch(component, 'type', (_: any, ret: any) => {
        // initial render
        afterPatch(ret.type.prototype, 'render', (_: any, ret2: any) => {
          const menuItems = ret2.props.children[0]; // always the first child
          if (!isOpeningAppContextMenu(menuItems)) return ret2;
          try {
            handleItemDupes(menuItems);
          } catch (error) {
            return ret2;
          }
          patchMenuItems(menuItems, appid);
          return ret2;
        });

        // when steam decides to regresh app overview
        afterPatch(ret.type.prototype, 'shouldComponentUpdate', ([nextProps]: any, shouldUpdate: any) => {
          try {
            handleItemDupes(nextProps.children);
          } catch (error) {
            // wrong context menu (probably)
            return shouldUpdate;
          }

          if (shouldUpdate === true) {
            patchMenuItems(nextProps.children, appid);
          }

          return shouldUpdate;
        });
        return ret;
      });
    } else {
      spliceArtworkItem(component.props.children, appid);
    }
    return component;
  });
  patches.unpatch = () => {
    patches.outer?.unpatch();
    patches.inner?.unpatch();
  };
  return patches;
};

/**
 * Game context menu component.
 */
const isViteMenuWrapper = (value: unknown): boolean => {
  if (typeof value !== 'function') return false;
  const source = Function.prototype.toString.call(value);
  return source.length < 220 && ['navigator:', 'instance:', '...'].every((marker) => source.includes(marker));
};

// Only patch components that actually expose the class render method.
const resolveMenuCandidate = (find: () => unknown): any => {
  try {
    const wrapper = find();
    if (typeof wrapper !== 'function') return;
    const component = fakeRenderComponent(wrapper as FC)?.type as any;
    if (typeof component?.prototype?.render === 'function') return component;
  } catch (error) {
    console.debug('[SteamGridDB] Context menu lookup failed', error);
  }
};

const resolveLibraryContextMenu = () => {
  // Keep the original lookup for webpack-based Steam clients.
  const legacy = resolveMenuCandidate(() => {
    const module = findModuleByExport((value: unknown) =>
      typeof value === 'function' && value.toString().includes('().LibraryContextMenu'));
    return Object.values(module ?? {}).find((value) =>
      typeof value === 'function' && value.toString().includes('navigator:'));
  });
  if (legacy) return legacy;

  const exported = resolveMenuCandidate(() => findModuleExport(isViteMenuWrapper));
  if (exported) return exported;

  // Decky UI 5 exposes module-scope variables; older loaders do not.
  // Keep the v4 type dependency and feature-detect the runtime API.
  // Wrapper signature informed by Decky-Metadata issue #82 / commit 3cf259c.
  const dfl = (window as Window & {
    DFL?: { findVar?: (filter: (value: unknown) => boolean) => unknown };
  }).DFL;
  return resolveMenuCandidate(() => dfl?.findVar?.(isViteMenuWrapper));
};

export const LibraryContextMenu = resolveLibraryContextMenu();

export default contextMenuPatch;
