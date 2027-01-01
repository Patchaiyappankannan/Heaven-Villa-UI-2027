import { useEffect, useState } from 'react';

const defaultSlides = ['/photos/hero1.jpg'];

export default function Hero({ slides = defaultSlides }) {
  const images = slides.length ? slides : defaultSlides;
  const [i, setI] = useState(0);
  const move = (step) => setI((current) => (current + step + images.length) % images.length);

  useEffect(() => {
    if (images.length < 2) return;
    const timer = setInterval(() => move(1), 5000);
    return () => clearInterval(timer);
  }, [images.length]);
  useEffect(() => setI(0), [images.length]);

  return (
    <div id="home" className="slider">
      {images.map((name, index) => (
        <img
          key={name}
          className={'hero-slide' + (index === i ? ' active' : '')}
          src={name}
          alt={index === i ? 'Lé Heaven Inn' : ''}
          aria-hidden={index !== i}
          loading={index === 0 ? 'eager' : 'lazy'}
        />
      ))}
      <div className="hero-shade" />
      <div className="hero-content">
        <p className="eyebrow">Private villa stay • Pondicherry</p>
        <h1>A quiet escape at Lé Heaven Inn</h1>
        <p>Slow mornings, calm evenings and a private home for your family near Serenity Beach.</p>
        <a className="cta" href="#rooms">Book your stay</a>
      </div>
      {images.length > 1 && <button className="prev" aria-label="Previous photo" onClick={() => move(-1)}>‹</button>}
      {images.length > 1 && <button className="next" aria-label="Next photo" onClick={() => move(1)}>›</button>}
      <div className="hero-dots" aria-label="Choose hero photo">
        {images.map((name, index) => (
          <button key={name} aria-label={`Show photo ${index + 1}`} aria-current={index === i} onClick={() => setI(index)} />
        ))}
      </div>
    </div>
  );
}
