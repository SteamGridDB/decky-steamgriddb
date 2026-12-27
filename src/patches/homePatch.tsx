import {
  afterPatch,
  findInReactTree,
  findSP,
  replacePatch,
  callOriginal,
  wrapReactType,
  libraryAssetImageClasses,
} from '@decky/ui';
import { RoutePatch, routerHook } from '@decky/api';

import { appportraitClasses, homeCarouselClasses } from '../static-classes';
// import LibraryImage from '../components/asset/LibraryImage';
// import { ASSET_TYPE } from '../constants';
import { addStyle, removeStyle } from '../utils/styleInjector';

import { rerenderAfterPatchUpdate } from './patchUtils';

let patch: RoutePatch | undefined;

/*
  Calculating the same way Steam does it
  175/262.5 is a hardcoded value in the library code
  Used as a fallback for first (?) render while afterPatch runs to get width
  Might break if user is changing asset container sizes via CSS, but only once
 */
const calculateDefaultCapsuleWidth = (newHeight: number) => {
  const originalWidth = 175;
  const originalHeight = 262.5;
  const ratio = originalWidth / originalHeight;
  return newHeight * ratio;
};

const isCarouselElement = (node: any) =>
  Array.isArray(node?.props?.games) && typeof node?.props?.onItemFocus === 'function';

/*
  Steam's recent games carousel can be wrapped by other plugins (for example a
  component that receives the carousel element through a prop such as `original`).
  `findInReactTree` only walks props/children/child/sibling, so it can miss the
  actual carousel element when it is passed inside another element's props.
  Walk React elements and element-valued props to find it regardless of wrappers.
 */
const findCarouselElement = (root: any): any => {
  const seen = new WeakSet<object>();
  const visit = (node: any, depth: number): any => {
    if (!node || typeof node !== 'object' || depth > 30 || seen.has(node)) return null;
    seen.add(node);

    if (Array.isArray(node)) {
      for (const item of node) {
        const found = visit(item, depth + 1);
        if (found) return found;
      }
      return null;
    }

    if (isCarouselElement(node)) return node;

    const props = node.props;
    if (!props || typeof props !== 'object') return null;

    if (props.children !== undefined) {
      const found = visit(props.children, depth + 1);
      if (found) return found;
    }

    for (const key of Object.keys(props)) {
      if (key === 'children' || key === 'games') continue;
      const value = props[key];
      if (!value || typeof value !== 'object') continue;
      if ((value as any).$$typeof) {
        const found = visit(value, depth + 1);
        if (found) return found;
      } else if (Array.isArray(value) && value.some((item) => item && typeof item === 'object' && (item as any).$$typeof)) {
        const found = visit(value, depth + 1);
        if (found) return found;
      }
    }

    return null;
  };

  return visit(root, 0);
};

/*
  Patches the output of a React element's render. Steam/Decky use both plain
  function components and memo/forwardRef objects depending on the client
  version, so handle both instead of assuming the type is always an object.
 */
const afterRender = (element: any, handler: (ret: any) => any) => {
  if (!element?.type) return null;

  if (typeof element.type === 'function') {
    return afterPatch(element, 'type', (_: Record<string, unknown>[], ret?: any) => handler(ret));
  }

  if (typeof element.type === 'object') {
    wrapReactType(element);
    if (typeof element.type?.type === 'function') {
      return afterPatch(element.type, 'type', (_: Record<string, unknown>[], ret?: any) => handler(ret));
    }
    if (typeof element.type?.render === 'function') {
      return afterPatch(element.type, 'render', (_: Record<string, unknown>[], ret?: any) => handler(ret));
    }
  }

  return null;
};

export const addHomePatch = (mounting = false, square = false, matchFeatured = false) => {
  if (patch) {
    removeHomePatch(true);
  }

  if (square && appportraitClasses.InRecentGames) {
    addStyle('sgdb-square-capsules-home', `
      /* only select home page */
      .${appportraitClasses.InRecentGames} .${libraryAssetImageClasses.Container}.${libraryAssetImageClasses.PortraitImage} {
        padding-top: 100% !important;
      }
    `);
  } else {
    removeStyle('sgdb-square-capsules-home');
  }

  patch = routerHook.addPatch('/library/home', (props) => {
    afterPatch(props.children, 'type', (_: Record<string, unknown>[], ret?: any) => {
      if (!ret) return ret;

      let cache2: any = null;
      afterRender(ret, (ret2: any) => {
        if (!ret2) return ret2;
        if (cache2) return cache2;

        let cache3: any = null;
        const recents = findInReactTree(ret2, (x) => x?.props && ('autoFocus' in x.props) && ('showBackground' in x.props));
        if (!recents) return ret2;

        afterRender(recents, (ret3: any) => {
          cache2 = ret2;
          if (!ret3) return ret3;
          if (cache3) return cache3;

          const p = findCarouselElement(ret3);
          if (!p) return ret3;

          afterRender(p, (ret4: any) => {
            // const cache6: any[] = []; // cache carousel items
            cache3 = ret3;
            if (!ret4) return ret4;

            afterRender(ret4, (ret5: any) => {
              if (!ret5) return ret5;
              const carouselProps = findInReactTree(ret5, (x) => x?.nItemHeight && x?.fnItemRenderer && x?.fnGetColumnWidth);
              if (!carouselProps) return ret5;

              const itemHeight = carouselProps.nItemHeight;
              let hasSeparator = false;
              /*
                Instead of hacking around with CSS to make the image square, make the featured
                item render the portrait component by changing the `bFeatured` flag to false.

                To get the first item in recents, Valve checks if the index is 0:
                  `bFeatured: 0 === t,`
                Can't get the index of the element from `fnItemRenderer`, so we just just check if the current
                position of the item (`nLeft`) in the carousel is leftmost (0) or out of the screen (negative float)
              */
              if (typeof carouselProps.fnItemRenderer === 'function') {
                afterPatch(carouselProps, 'fnItemRenderer', (_: Record<string, unknown>[], ret6?: any) => {
                  if (!ret6?.props) return ret6;
                  if (ret6.props.nLeft <= 0 && ('bFeatured' in ret6.props)) {
                    ret6.props.bFeatured = !matchFeatured;
                  }

                  // find the separator item if it's there
                  if (
                    !('bFeatured' in ret6.props) &&
                    ret6.props?.focusable === false &&
                    ret6.props?.className?.includes(homeCarouselClasses.FeaturedSeparator)
                  ) {
                    hasSeparator = true;
                  }

                  return ret6;
                });
              }

              /* Unminified version of `fnGetColumnWidth`:
                if (index === 0 && showFeaturedItem) {
                  return (690 / 215) * nItemWidth;
                } else if (games[index] === 0) { // not so sure about this
                  return 10;
                } else {
                  return nItemWidth;
                }
              */
              let siblingWidth = 0;
              if (typeof carouselProps.fnGetColumnWidth === 'function') {
                afterPatch(carouselProps, 'fnGetColumnWidth', ([index], colWidth: number) => {
                  if (hasSeparator && index === 2) {
                    siblingWidth = colWidth;
                  } else if (!hasSeparator && index === 1) {
                    siblingWidth = colWidth;
                  }
                  return colWidth;
                });
                replacePatch(carouselProps, 'fnGetColumnWidth', ([index]) => {
                  // Leave horizontal grid as wide
                  if (index === 0 && !matchFeatured) return callOriginal;

                  /* this is how valve does it -.-
                    height: a - parseInt(or().LabelHeight)
                  */
                  const capsuleHeight = itemHeight - parseInt(homeCarouselClasses.LabelHeight ?? '0');
                  // the separator item should not be changed
                  if (index === 1 && hasSeparator) {
                    return callOriginal;
                  }
                  if (square) return capsuleHeight;
                  return siblingWidth ? siblingWidth : calculateDefaultCapsuleWidth(capsuleHeight);
                });
              }
              return ret5;
            });
            return ret4;
          });
          return ret3;
        });
        return ret2;
      });
      return ret;
    });
    return props;
  });

  // ? Always rerender bc onMount users land here too.
  // rerenderAfterPatchUpdate();
  if (!mounting) rerenderAfterPatchUpdate();
};

export function removeHomePatch(unmounting = false): void {
  if (patch) {
    findSP().window.document.getElementById('sgdb-square-capsules-home')?.remove();
    routerHook.removePatch('/library/home', patch);
    patch = undefined;

    if (!unmounting) rerenderAfterPatchUpdate();
  }
}
