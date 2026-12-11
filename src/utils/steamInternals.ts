import { findModuleExport, findVar, findScopeDetailsByVar } from '@decky/ui';

import { warnOnce } from './log';

type ValueFilter = (value: any, name?: any) => boolean;

/** Source code of a function, or '' for anything else. Never throws (unlike `value.toString()` on proxies). */
export const fnSource = (value: unknown): string => {
  if (typeof value !== 'function') return '';
  try {
    return Function.prototype.toString.call(value);
  } catch {
    return '';
  }
};

/**
 * True on the ES-module Steam client (SteamOS 3.8+ previews from late 2026) when the loader ships @decky/ui 5+,
 * which can search module-scope variables. Older loaders (@decky/ui 4) only know webpack exports.
 */
export const canSearchModuleScopes = (): boolean => typeof findVar === 'function' && typeof findScopeDetailsByVar === 'function';

/**
 * Finds a Steam internal either as a module export (webpack Steam) or as a module-scope variable (ES-module Steam).
 * Returns undefined instead of throwing.
 */
export const findExportOrVar = (filter: ValueFilter): any => {
  try {
    const found = findModuleExport(filter);
    if (found) return found;
  } catch (err) {
    warnOnce(`findModuleExport:${fnSource(filter)}`, 'module export lookup failed', err);
  }
  if (!canSearchModuleScopes()) return undefined;
  try {
    return findVar(filter);
  } catch (err) {
    warnOnce(`findVar:${fnSource(filter)}`, 'module scope lookup failed', err);
    return undefined;
  }
};

/**
 * Like findScopeDetailsByVar but safe on old loaders.
 * Returns the whole module scope the matching variable lives in, plus the variable.
 */
export const findScopeOfVar = (filter: ValueFilter): [scope: any, value: any] | undefined => {
  if (!canSearchModuleScopes()) return undefined;
  try {
    const [scope, value] = findScopeDetailsByVar(filter);
    return scope ? [scope, value] : undefined;
  } catch (err) {
    warnOnce(`findScopeDetailsByVar:${fnSource(filter)}`, 'module scope lookup failed', err);
    return undefined;
  }
};

/** Runs a lookup, turning exceptions into undefined. */
export const tryFind = <T>(lookup: () => T): T | undefined => {
  try {
    return lookup() ?? undefined;
  } catch {
    return undefined;
  }
};
