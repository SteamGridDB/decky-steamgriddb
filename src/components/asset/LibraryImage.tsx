import { FC, CSSProperties } from 'react';

import { warnOnce } from '../../utils/log';
import { findExportOrVar, fnSource } from '../../utils/steamInternals';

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

const SteamLibraryImage = findExportOrVar((e) => fnSource(e).includes('Either rgSources or app must be specified')) as FC<LibraryImageProps> | undefined;

// Steam's own library image component; renders nothing (instead of crashing the page) if a Steam update hid it.
const MissingLibraryImage: FC<LibraryImageProps> = () => {
  warnOnce('LibraryImage', 'Steam LibraryImage component not found, artwork previews are disabled');
  return null;
};

const LibraryImage: FC<LibraryImageProps> = SteamLibraryImage ?? MissingLibraryImage;

export default LibraryImage;
