import {
  Module,
  Export,
  findModuleByExport,
  fakeRenderComponent,
  createModuleMapping,
} from '@decky/ui';
import { ComponentType, FC } from 'react';

import { warnOnce } from '../utils/log';
import { findScopeOfVar, fnSource, tryFind } from '../utils/steamInternals';

type AdaptiveNavGlyphProps = {
  button: number;
  bAllowKeyboard?: boolean;
  bKnockout?: boolean;
  className?: string;
};

const isComponent = (value: any): boolean =>
  typeof value === 'function' ||
  (typeof value === 'object' && value !== null && (
    value.$$typeof === Symbol.for('react.memo') ||
    value.$$typeof === Symbol.for('react.forward_ref')
  ));

/*
  ES-module Steam: the glyph component is an unexported, mobx-wrapped memo, so its own source can't be matched.
  Steam renders it as `(0,x.jsx)(Glyph,{bAllowKeyboard:!0,button:...})`, so find such a caller in a module scope
  and read the component out of that same scope by its (minified) name.
*/
const GLYPH_CALLER_PATTERN = /\(([\w$]+),\{bAllowKeyboard:!0,button:/;

const findGlyphInModuleScope = (): Module | undefined => {
  const found = findScopeOfVar((value) => GLYPH_CALLER_PATTERN.test(fnSource(value)));
  if (!found) return undefined;
  const [scope, caller] = found;
  const name = GLYPH_CALLER_PATTERN.exec(fnSource(caller))?.[1];
  const component = name ? scope?.[name] : undefined;
  return isComponent(component) ? component : undefined;
};

// Webpack Steam: a module exporting the glyph next to a function reading GamepadUI_KeyboardNavGlyphsDisabled.
const findGlyphInWebpackExports = (): Module | undefined => {
  let glyphModules: any = tryFind(() => findModuleByExport((e) => fnSource(e).includes('GamepadUI_KeyboardNavGlyphsDisabled')));
  if (!glyphModules) {
    // filter down to modules that only have 2 exports that are memoized components
    // super unstable but all this will never run once steam switches thge current beta to stable
    const glyphModulesOld = tryFind(() => createModuleMapping((mod) => {
      if (!mod || typeof mod !== 'object') return false;

      const exports = Object.values(mod);

      return exports.length === 2 &&
      exports.every((e: Export) =>
        e?.$$typeof === Symbol.for('react.memo') &&
        typeof e.type === 'function'
      );
    }).values());

    glyphModules = glyphModulesOld ? Array.from(glyphModulesOld).flatMap((mod) => Object.values(mod)) : [];
  }

  return Object.values(glyphModules).find((mod: Module) => {
    if (typeof mod?.type !== 'function') return false;

    try {
      return fakeRenderComponent(() => {
        const rendered = mod.type({
          button: 2,
          bAllowKeyboard: false,
        });
        const props = rendered?.props;
        return props != null &&
              'controllerType' in props &&
              'controllerStyle' in props &&
              'controllerSource' in props &&
              'controllerModeInput' in props;
      }, { useSyncExternalStore: (_: any, x: () => any) => x?.() });
    } catch {
      return false;
    }
  });
};

const SteamAdaptiveNavGlyph = (tryFind(findGlyphInModuleScope) ?? tryFind(findGlyphInWebpackExports)) as
  ComponentType<AdaptiveNavGlyphProps> | undefined;

// Glyphs are decoration only: without Steam's component render nothing instead of crashing the panel.
const MissingAdaptiveNavGlyph: FC<AdaptiveNavGlyphProps> = () => {
  warnOnce('AdaptiveNavGlyph', 'Steam controller glyph component not found, button glyphs are hidden');
  return null;
};

const AdaptiveNavGlyph: ComponentType<AdaptiveNavGlyphProps> = SteamAdaptiveNavGlyph ?? MissingAdaptiveNavGlyph;

export default AdaptiveNavGlyph;
