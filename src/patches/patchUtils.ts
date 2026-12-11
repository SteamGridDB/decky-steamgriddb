import { Navigation, afterPatch, replacePatch, callOriginal, Patch } from '@decky/ui';

import { warnOnce } from '../utils/log';

export function rerenderAfterPatchUpdate(): void {
  if (window.location.pathname.startsWith('/routes/library/home')) {
    Navigation.Navigate('/library/home');
    // ? We need to navigate back to not clog up the nav.
    Navigation.NavigateBack();
  } else if (window.location.pathname.startsWith('/routes/library')) {
    Navigation.Navigate('/library');
    // ? We need to navigate back to not clog up the nav.
    Navigation.NavigateBack();
  }
}

const reportPatchFailure = (label: string, err: unknown) => {
  warnOnce(`patch:${label}`, `${label} patch failed (Steam UI changed?), leaving Steam's UI unchanged`, err);
};

/**
 * afterPatch whose handler can't break Steam's rendering: if it throws (e.g. a React tree lookup no longer
 * matches after a Steam update), the original return value is passed through and a warning is logged once.
 */
export const safeAfterPatch = (
  label: string,
  object: any,
  property: string,
  handler: (args: any[], ret?: any) => any
): Patch => afterPatch(object, property, function (this: any, args: any[], ret?: any) {
  try {
    return handler.call(this, args, ret);
  } catch (err) {
    reportPatchFailure(label, err);
    return ret;
  }
});

/** replacePatch that falls back to Steam's original function if the handler throws. */
export const safeReplacePatch = (
  label: string,
  object: any,
  property: string,
  handler: (args: any[]) => any
): Patch => replacePatch(object, property, function (this: any, args: any[]) {
  try {
    return handler.call(this, args);
  } catch (err) {
    reportPatchFailure(label, err);
    return callOriginal;
  }
});

/** Wraps a routerHook patch so a failing lookup returns the route untouched. */
export const safeRoutePatch = <T>(label: string, patcher: (props: T) => T) => (props: T): T => {
  try {
    return patcher(props);
  } catch (err) {
    reportPatchFailure(label, err);
    return props;
  }
};
