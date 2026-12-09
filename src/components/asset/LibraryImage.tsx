import { FC, CSSProperties } from 'react';
import { findModuleExport, Export } from '@decky/ui';

export interface LibraryImageProps {
  app?: AppStoreAppOverview;
  rgSources?: any;
  appid?: number;
  eAssetType: eAssetType;
  className?: string;
  imageClassName?: string;
  allowCustomization?: boolean;
  neverShowTitle?: boolean;
  name?: string;
  suppressTransitions?: boolean;
  bShortDisplay?: boolean;
  backgroundType?: 'transparent';
  onIncrementalError?: (evt: Event, t: any, r: any) => void;
  onLoad?: (evt: Event) => void;
  onError?: (evt: Event) => void;
  style?: CSSProperties;
}

const isLibraryImage = (e: Export): boolean =>
  typeof e === 'function' &&
  Function.prototype.toString.call(e).includes(
    'Either rgSources or app must be specified'
  );

const resolveLibraryImage = (): FC<LibraryImageProps> | undefined => {
  try {
    const exported = findModuleExport(isLibraryImage);

    if (typeof exported === 'function') {
      console.info('[SGDB-COMPAT] LibraryImage resolved via export');
      return exported as FC<LibraryImageProps>;
    }
  } catch (error) {
    console.warn('[SGDB-COMPAT] LibraryImage export lookup failed', error);
  }

  const dfl = (window as Window & {
    DFL?: {
      findVar?: (filter: (value: Export) => boolean) => unknown;
    };
  }).DFL;

  try {
    const scoped = dfl?.findVar?.(isLibraryImage);

    if (typeof scoped === 'function') {
      console.info('[SGDB-COMPAT] LibraryImage resolved via findVar');
      return scoped as FC<LibraryImageProps>;
    }
  } catch (error) {
    console.warn('[SGDB-COMPAT] LibraryImage scope lookup failed', error);
  }

  console.warn('[SGDB-COMPAT] LibraryImage missing');
  return undefined;
};

const LibraryImage: FC<LibraryImageProps> =
  resolveLibraryImage() ?? (({ className, style }) => (
    <div className={className} style={style}>
      Artwork preview unavailable
    </div>
  ));

export default LibraryImage;