import { libraryAssetImageClasses } from '@decky/ui';

import { appportraitClasses } from '../static-classes';
import { updateStyle } from '../utils/styleInjector';

export const addCapsuleGlowPatch = (glowAmount: number) => {
  if (!appportraitClasses.HoversEnabled) return;
  if (!(libraryAssetImageClasses?.PortraitImage && libraryAssetImageClasses?.GreyBackground && libraryAssetImageClasses?.Container)) return;
  const glowSelector = `.${libraryAssetImageClasses.PortraitImage}.${libraryAssetImageClasses.GreyBackground}.${libraryAssetImageClasses?.Container}`;
  updateStyle('sgdb-capsule-glow', `
    .${appportraitClasses.HoversEnabled}:hover > ${glowSelector},
    .${appportraitClasses.HoversEnabled}.gpfocuswithin > ${glowSelector} {
      opacity: ${glowAmount/100} !important;
    }
  `);
};
