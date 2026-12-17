import { IAppOverview } from '@decky/ui';

import { ASSET_TYPE } from '../constants';

// Makes Steam reload an official game's icon from disk, shortcuts have no icon_hash
const bumpSteamIconCacheVersion = (overview: IAppOverview) => {
  if (!overview.icon_hash) return;

  // % 256 keeps the last 8 bits, which are Steam's flags for tracking cached assets
  const cachedAssets = (overview.local_cache_version ?? 0) % 256;
  // targets the icon's flag, so no other flag gets modified
  const iconCached = 1 << ASSET_TYPE.icon;
  // the timestamp changes the image url, * 256 keeps it clear of the flags
  overview.local_cache_version = Date.now() * 256 + (cachedAssets | iconCached);
};

export default bumpSteamIconCacheVersion;
