import { useEffect, useRef, useState } from 'react';

let lottiePromise;

function loadLottie() {
  if (window.lottie) return Promise.resolve(window.lottie);
  if (lottiePromise) return lottiePromise;
  lottiePromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://cdn.jsdelivr.net/npm/lottie-web@5.13.0/build/player/lottie.min.js';
    script.async = true;
    script.onload = () => window.lottie ? resolve(window.lottie) : reject(new Error('Lottie player did not initialize'));
    script.onerror = () => reject(new Error('Unable to load Lottie player'));
    document.head.appendChild(script);
  });
  return lottiePromise;
}

export default function Loader({ label = 'Loading...' }) {
  const animationRef = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let animation;
    loadLottie()
      .then((lottie) => {
        if (cancelled) return;
        animation = lottie.loadAnimation({
          container: animationRef.current,
          renderer: 'svg',
          loop: true,
          autoplay: true,
          path: '/loader/loader.json',
        });
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      animation?.destroy();
    };
  }, []);

  return (
    <div className="app-loader" role="status" aria-label={label}>
      <div className="app-loader-animation" ref={animationRef} aria-hidden="true" />
      <span>{failed ? 'Unable to load loader animation' : label}</span>
    </div>
  );
}
