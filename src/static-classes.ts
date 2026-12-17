import { findModule, findClassModule } from '@decky/ui';

export const homeCarouselClasses = findClassModule((mod) => typeof mod === 'object' && mod?.Featured && mod?.LabelHeight && mod?.CarouselGameLabelWrapper);
export const appportraitClasses = findClassModule((mod) => typeof mod === 'object' && mod?.AppPortraitBanner);
export const appgridClasses = findModule((mod) => typeof mod === 'object' && mod?.LibraryImageBackgroundGlow);
