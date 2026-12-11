import { findModuleExport, Export } from '@decky/ui';
import { FC, HTMLAttributes } from 'react';

import { gamepadLibraryClasses } from '../static-classes';
import { tryFind } from '../utils/steamInternals';

// @decky/ui class maps first (ES-module Steam), then the old webpack string exports.
const findFilterClass = (name: string): string | undefined =>
  gamepadLibraryClasses?.[name] ??
  tryFind(() => findModuleExport((e: Export, exportName: any) => typeof e === 'string' && exportName === name));

export const appGridFilterHeaderClass = findFilterClass('AppGridFilterHeader');

const appGridFilterTextClass = findFilterClass('AppGridFilterText');

const AppGridFilterBar: FC<HTMLAttributes<HTMLDivElement>> = ({ children, ...rest }) => (
  <div {...rest}>
    <div className={appGridFilterHeaderClass}>
      <span className={appGridFilterTextClass}>
        {children}
      </span>
    </div>
  </div>
);

export default AppGridFilterBar;
