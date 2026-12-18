import { findClassModule } from '@decky/ui';

export const homeCarouselClasses: {
  FeaturedSeparator?: string;
  LabelHeight?: string;
} = findClassModule((mod) => typeof mod === 'object' && mod?.Featured && mod?.LabelHeight && mod?.CarouselGameLabelWrapper) || {};
export const appportraitClasses: {
  AppPortraitBanner?: string;
  InRecentGames?: string;
  HoversEnabled?: string;
} = findClassModule((mod) => typeof mod === 'object' && mod?.AppPortraitBanner) || {};
