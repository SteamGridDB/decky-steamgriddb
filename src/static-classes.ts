import {
  findModule,
  findClassModule,
  gamepadLibraryClasses as dflGamepadLibraryClasses,
  libraryAssetImageClasses as dflLibraryAssetImageClasses,
} from '@decky/ui';

import { warnOnce } from './utils/log';
import { canSearchModuleScopes, tryFind } from './utils/steamInternals';

type ClassModule = Record<string, string>;

const hasClasses = (mod: any, keys: string[]): mod is ClassModule =>
  !!mod && typeof mod === 'object' && keys.every((key) => typeof mod[key] === 'string' && mod[key] !== '');

/**
 * Resolves a Steam CSS module. Each candidate is tried in order; the first one that has every `required` class wins.
 * Candidates cover the ES-module Steam client (@decky/ui 5 static class maps, findClassModule on module scopes)
 * and the older webpack client (findModule on exports).
 * `esmFallback` holds class names of the ES-module client (stable hashes, also used by @decky/ui 5's own maps)
 * for classes Steam no longer keeps in a class object; only used there.
 * Returns undefined when nothing matches: callers must then skip the feature, not crash.
 */
const resolveClasses = (
  label: string,
  required: string[],
  candidates: (() => any)[],
  esmFallback?: ClassModule
): ClassModule | undefined => {
  for (const candidate of candidates) {
    const mod = tryFind(candidate);
    if (hasClasses(mod, required)) return mod;
  }
  if (esmFallback && canSearchModuleScopes() && hasClasses(esmFallback, required)) return esmFallback;
  warnOnce(`classes:${label}`, `Steam CSS classes "${label}" not found, related styling is disabled`);
  return undefined;
};

export const libraryAssetImageClasses = resolveClasses('libraryAssetImage', ['Container', 'PortraitImage'], [
  () => dflLibraryAssetImageClasses,
  () => findModule((mod) => typeof mod === 'object' && mod?.PortraitImage && mod?.Container && mod?.LandscapeImage),
]);

export const gamepadLibraryClasses = resolveClasses('gamepadLibrary', ['GamepadLibrary'], [
  () => dflGamepadLibraryClasses,
  () => findClassModule((m) => m.GamepadLibrary && m.AppGridFilterHeader),
  () => findModule((mod) => typeof mod === 'object' && mod?.GamepadLibrary),
]);

export const homeCarouselClasses = resolveClasses('homeCarousel', ['CarouselGameLabelWrapper', 'FeaturedSeparator', 'LabelHeight'], [
  () => findClassModule((m) => m.Featured && m.LabelHeight && m.CarouselGameLabelWrapper),
  () => findModule((mod) => typeof mod === 'object' && mod?.Featured && mod?.LabelHeight && mod?.CarouselGameLabelWrapper),
]);

export const appportraitClasses = resolveClasses('appportrait', ['HoversEnabled', 'InRecentGames'], [
  () => findClassModule((m) => m.AppPortraitBanner && m.HoversEnabled),
  () => findModule((mod) => typeof mod === 'object' && mod?.AppPortraitBanner),
]);

export const appgridClasses = resolveClasses('appgrid', ['LibraryImageBackgroundGlow'], [
  () => findClassModule((m) => m.LibraryImageBackgroundGlow),
  () => findModule((mod) => typeof mod === 'object' && mod?.LibraryImageBackgroundGlow),
], {
  // ES-module Steam inlines this class name as a string constant
  LibraryImageBackgroundGlow: 'HPyb0UmuLIA-',
});

// seems to have Marquee, info box, and subheader stuff
export const miscInfoClasses = resolveClasses('miscInfo', ['Container', 'Content'], [
  () => findClassModule((m) => m.ResetOnPause && m.Content && m.Playing && m.BackgroundAnimation && m.Container),
  () => findClassModule((m) => m.ResetOnPause && m.Content && m.Playing && m.Marquee && m.Container),
], {
  // Marquee classes on ES-module Steam
  Container: 'NbIMWHffcxM-',
  Content: 'mD402PM9LNI-',
});
