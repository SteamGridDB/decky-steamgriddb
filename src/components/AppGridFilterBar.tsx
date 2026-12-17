import { gamepadLibraryClasses } from '@decky/ui';
import { FC, HTMLAttributes } from 'react';

const AppGridFilterBar: FC<HTMLAttributes<HTMLDivElement>> = ({ children, ...rest }) => (
  <div {...rest}>
    <div className={gamepadLibraryClasses.AppGridFilterHeader}>
      <span className={gamepadLibraryClasses.AppGridFilterText}>
        {children}
      </span>
    </div>
  </div>
);

export default AppGridFilterBar;