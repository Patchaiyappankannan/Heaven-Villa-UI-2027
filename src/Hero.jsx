import { useEffect, useState } from 'react';

const slides = ['hero1', 'hero2', 'hero3'];

export default function Hero() {
  const [i, setI] = useState(0);
  const move = (step) => setI((current) => (current + step + slides.length) % slides.length);

  useEffect(() => {
    const timer = setInterval(() => move(1), 5000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div id="home" className="slider">
      {slides.map((name, index) => (
        <img
          key={name}
          className={'hero-slide' + (index === i ? ' active' : '')}
          src={`/photos/${name}.jpg`}
          alt={index === i ? 'Lé Heaven Inn' : ''}
          aria-hidden={index !== i}
        />
      ))}
      <div className="hero-shade" />
      <div className="hero-content">
        <p className="eyebrow">Private villa stay • Pondicherry</p>
        <h1>A quiet escape at Lé Heaven Inn</h1>
        <p>Slow mornings, calm evenings and a private home for your family near Serenity Beach.</p>
        <a className="cta" href="#rooms">Book your stay</a>
      </div>
      <button className="prev" aria-label="Previous photo" onClick={() => move(-1)}>‹</button>
      <button className="next" aria-label="Next photo" onClick={() => move(1)}>›</button>
      <div className="hero-dots" aria-label="Choose hero photo">
        {slides.map((name, index) => (
          <button key={name} aria-label={`Show photo ${index + 1}`} aria-current={index === i} onClick={() => setI(index)} />
        ))}
      </div>
    </div>
  );
}
