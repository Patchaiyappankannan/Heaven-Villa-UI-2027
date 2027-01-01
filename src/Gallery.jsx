import { useEffect, useState } from 'react';

const defaultImages = [
  { name: 'gallery1', ext: 'jpg' },
  { name: 'gallery2', ext: 'jpg' },
  { name: 'gallery3', ext: 'jpg' },
  { name: 'gallery4', ext: 'jpg' },
  { name: 'gallery5', ext: 'jpg' },
  { name: 'gallery6', ext: 'jpg' },
  { name: 'gallery7', ext: 'jpg' },
  { name: 'gallery8', ext: 'jpg' },
  { name: 'gallery9', ext: 'jpg' },
];

export default function Gallery({ images = defaultImages }) {
  const galleryImages = images.length ? images : defaultImages;
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const move = (step) => setActive((current) => (current + step + galleryImages.length) % galleryImages.length);

  useEffect(() => {
    if (paused) return;
    const timer = setInterval(() => move(1), 4500);
    return () => clearInterval(timer);
  }, [paused]);

  return (
    <div
      className="gallery-3d"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="gallery-3d-track">
        {galleryImages.map((image, index) => {
          let offset = (index - active + galleryImages.length) % galleryImages.length;
          if (offset > galleryImages.length / 2) offset -= galleryImages.length;
          const abs = Math.abs(offset);
          return (
            <button
              key={typeof image === 'string' ? image : image.name}
              type="button"
              className={`gallery-3d-card${offset === 0 ? ' active' : ''}${abs > 2 ? ' hidden' : ''}`}
              style={{
                '--tx': `${offset * 42}%`,
                '--tx-mobile': `${offset * 55}%`,
                '--tz': `${abs * -190}px`,
                '--tz-mobile': `${abs * -150}px`,
                '--ry': `${offset * -24}deg`,
                '--ry-mobile': `${offset * -22}deg`,
                '--scale': 1 - abs * .08,
                '--scale-mobile': 1 - abs * .1,
                '--opacity': 1 - abs * .16,
                '--brightness': 1 - abs * .12,
              }}
              onClick={() => offset !== 0 && setActive(index)}
              aria-label={offset === 0 ? `Gallery image ${index + 1}` : `Show gallery image ${index + 1}`}
              aria-current={offset === 0}
            >
              <img src={typeof image === 'string' ? image : `/photos/${image.name}.${image.ext}`} alt={`Lé Heaven Inn gallery ${index + 1}`} loading="lazy" decoding="async" />
              <span className="gallery-caption">
                <small>Lé Heaven Inn</small>
                <strong>{String(index + 1).padStart(2, '0')}</strong>
              </span>
            </button>
          );
        })}
      </div>
      <button className="gallery-prev" type="button" aria-label="Previous gallery image" onClick={() => move(-1)}>‹</button>
      <button className="gallery-next" type="button" aria-label="Next gallery image" onClick={() => move(1)}>›</button>
      <div className="gallery-dots">
        {galleryImages.map((image, index) => (
          <button key={typeof image === 'string' ? image : image.name} type="button" aria-label={`Show gallery image ${index + 1}`} aria-current={index === active} onClick={() => setActive(index)} />
        ))}
      </div>
    </div>
  );
}
