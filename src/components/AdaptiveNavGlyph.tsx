import { findVar } from '@decky/ui';

type AdaptiveNavGlyphProps = {
  button: number;
  bAllowKeyboard?: boolean;
  bKnockout?: boolean;
  className?: string;
};

const HomeButtonGlyph = findVar((v) => {
  if (typeof v !== 'function') return false;

  const src = v.toString();

  return ['.HomeMenu', 'button:', 'className:', '.className'].every((str) => src.includes(str));
});

const AdaptiveNavGlyph = HomeButtonGlyph({})?.type as React.ComponentType<AdaptiveNavGlyphProps>;

export default AdaptiveNavGlyph;
