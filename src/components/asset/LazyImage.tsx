import {
  FC,
  useEffect,
  useState,
  useRef,
  ImgHTMLAttributes,
  useCallback,
} from 'react';
import { IconsModule } from '@decky/ui';

interface LazyImage extends ImgHTMLAttributes<HTMLImageElement | HTMLVideoElement> {
  isVideo?: boolean,
  unloadWhenOutside?: boolean,
  marginOffset?: IntersectionObserverInit['rootMargin'];
  scrollContainer?: IntersectionObserverInit['root'];
  src: string,
  wrapperProps?: any,
  blurBackground?: boolean,
}

const LazyImageContent: FC<LazyImage> = ({
  isVideo = false,
  unloadWhenOutside = false,
  marginOffset,
  scrollContainer,
  src,
  wrapperProps,
  blurBackground = false,
  ...props
}) => {
  const [inViewport, setInViewport] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const intersectRef = useRef<HTMLDivElement>(null);

  const imgRefCb = useCallback((img: HTMLImageElement | HTMLVideoElement | null) => {
    if (!img) return;

    const onLoad = () => {
      if (isVideo) {
        (img as HTMLVideoElement).play();
      }
      setLoading(false);
    };
    const onError = () => setError(true);

    if (isVideo) {
      img.addEventListener('canplaythrough', onLoad);
    } else {
      img.addEventListener('load', onLoad);
    }
    img.addEventListener('error', onError);
    return () => {
      if (isVideo) {
        img.removeEventListener('canplaythrough', onLoad);
      } else {
        img.removeEventListener('load', onLoad);
      }
      img.removeEventListener('error', onError);
    };
  }, [isVideo]);

  useEffect(() => {
    if (!intersectRef.current) return;

    const observer = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && entry.intersectionRatio >= .5) {
          setInViewport(true);
          if (!unloadWhenOutside) {
            observer.unobserve(entry.target);
          }
        } else if (unloadWhenOutside && !loading && entry.intersectionRatio === 0) {
          /* If completely out of view and already loaded, reset state.
             images/videos should be cached by CEF so when back to view they will load instantly */
          setInViewport(false);
          setLoading(true);
        }
      });
    }, { threshold: [.5, 0], rootMargin: marginOffset, root: scrollContainer });

    observer.observe(intersectRef.current);
    return () => {
      observer.disconnect();
    };
  }, [loading, marginOffset, unloadWhenOutside, scrollContainer, src]);

  return (
    <div
      ref={intersectRef}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }}
      {...wrapperProps}
    >
      {error && <IconsModule.WiredNetworkWarning style={{ height: '2em' }} />}

      {(inViewport && !isVideo && error !== true) && (
        <>
          {blurBackground && (
            <img
              className="blur-bg"
              data-loaded={loading ? 'false' : 'true'}
              src={src}
              {...props}
            />
          )}
          <img
            ref={imgRefCb}
            data-loaded={loading ? 'false' : 'true'}
            src={src}
            {...props}
          />
        </>
      )}

      {(inViewport && isVideo && error !== true) && (
        <video
          ref={imgRefCb}
          data-loaded={loading ? 'false' : 'true'}
          src={src}
          autoPlay={false}
          muted
          loop
          playsInline
          {...props}
        />
      )}
    </div>
  );
};

/* https://react.dev/learn/you-might-not-need-an-effect#resetting-all-state-when-a-prop-changes */
export const LazyImage: FC<LazyImage> = (props) => (
  <LazyImageContent key={props.src} {...props} />
);

export default LazyImage;
