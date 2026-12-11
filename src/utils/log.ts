const LOG_PREFIX = ['%c ·SGDB· ', 'background: #000; color: #4e9ac6; font-weight: 600'];

export default (...params: any[]) => {
  if (process.env.ROLLUP_ENV !== 'production') window.console['log'](...LOG_PREFIX, ...params);
};

const warned = new Set<string>();

/**
 * Always-on warning (also in production builds), printed once per key.
 * Used when a Steam internal could not be found and a feature is disabled instead of crashing.
 */
export const warnOnce = (key: string, ...params: any[]) => {
  if (warned.has(key)) return;
  warned.add(key);
  window.console['warn'](...LOG_PREFIX, ...params);
};
