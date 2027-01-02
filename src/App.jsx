import { useEffect, useState } from 'react';
import Rooms from './Rooms.jsx';
import Hero from './Hero.jsx';
import Photo from './Photo.jsx';
import Admin from './Admin.jsx';
import Gallery from './Gallery.jsx';
import * as defaults from './content';
import { useOffer } from './OfferContext.jsx';
import { apiUrl } from './apiUrl';
import Loader from './Loader.jsx';

const menu = [['home', 'Home'], ['facilities', 'Facilities'], ['rooms', 'Rooms'], ['gallery', 'Gallery'], ['contact', 'Contact']];

const facilityIcons = {
  'Free Wi-Fi': 'M3 8a14 14 0 0 1 18 0M6.5 11.5a9 9 0 0 1 11 0M10 15a4 4 0 0 1 4 0M12 19h.01',
  Parking: 'M6 3h7a5 5 0 0 1 0 10h-4v8H6V3Zm3 3v4h4a2 2 0 0 0 0-4H9Z',
  'Hot water': 'M12 2S5 10 5 15a7 7 0 0 0 14 0c0-5-7-13-7-13Zm0 16a3 3 0 0 1-3-3',
  'Air conditioning': 'M12 2v20M4.2 6.5l15.6 11M4.2 17.5l15.6-11M8 4l4 3 4-3M8 20l4-3 4 3M3 10l4 1-1-4M21 14l-4-1 1 4M3 14l4-1-1 4M21 10l-4 1 1-4',
  Kitchen: 'M7 2v7M4 2v7a3 3 0 0 0 6 0V2M7 9v13M16 2v20M16 2c4 2 5 7 0 10',
  Garden: 'M12 22V10M12 10C6 10 3 7 3 3c5 0 9 2 9 7Zm0 4c6 0 9-3 9-7-5 0-9 2-9 7Z',
  'Swimming pool': 'M2 16c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1 2-1 4-1M2 20c2 0 2-1 4-1s2 1 4 1 2-1 4-1 2 1 4 1 2-1 4-1M7 12V7h5l3 5M7 7l-2-2M5 12h13',
  'Extra beds': 'M3 7v10M3 12h18M21 7v10M7 7h5a3 3 0 0 1 3 3v2H7V7Z',
  'Dental kit': 'M12 3c-2.5-1.5-5.5-.5-6 2-.7 3.2 1.2 5.2 2 7.8.7 2.2.5 5.2 2.2 5.2 1.2 0 1.1-3.2 1.8-4.5.7 1.3.6 4.5 1.8 4.5 1.7 0 1.5-3 2.2-5.2.8-2.6 2.7-4.6 2-7.8-.5-2.5-3.5-3.5-6-2Z',
};

function FacilityIcon({ name }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={facilityIcons[name] || facilityIcons.Garden} />
    </svg>
  );
}

export default function App() {
  const [hash, setHash] = useState(location.hash);
  const [open, setOpen] = useState(false);
  const { offer, isVisible, closeOffer } = useOffer();
  useEffect(() => {
    const update = () => setHash(location.hash);
    addEventListener('hashchange', update);
    return () => removeEventListener('hashchange', update);
  }, []);
  useEffect(() => {
    if (!open) return;
    const handleEscape = (event) => event.key === 'Escape' && setOpen(false);
    const handleResize = () => window.innerWidth > 1120 && setOpen(false);
    addEventListener('keydown', handleEscape);
    addEventListener('resize', handleResize);
    return () => {
      removeEventListener('keydown', handleEscape);
      removeEventListener('resize', handleResize);
    };
  }, [open]);
  const isAdmin = hash === '#admin' || location.pathname.startsWith('/admin');
  const [content, setContent] = useState(defaults);
  const [initialContentLoading, setInitialContentLoading] = useState(true);
  const [active, setActive] = useState('home');
  useEffect(() => {
    if (isAdmin) return;
    const loadContent = (initial = false) => fetch(apiUrl('/content'))
      .then((r) => (r.ok ? r.json() : null))
      .then((c) => c && setContent(c))
      .catch(() => {})
      .finally(() => {
        if (initial) setInitialContentLoading(false);
      });
    const syncContent = (e) => {
      if (e.key === 'websiteContentRevision') loadContent();
    };
    loadContent(true);
    addEventListener('storage', syncContent);
    const watch = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-30% 0px -65% 0px' },
    );
    menu.forEach(([id]) => { const el = document.getElementById(id); if (el) watch.observe(el); });
    const reveal = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && e.target.classList.add('visible')),
      { threshold: .18 },
    );
    document.querySelectorAll('.facility-reveal').forEach((el) => reveal.observe(el));
    return () => {
      removeEventListener('storage', syncContent);
      watch.disconnect();
      reveal.disconnect();
    };
  }, [isAdmin, initialContentLoading]);
  const { facilities, contact } = content;
  const displayImages = content.images || defaults.images;
  useEffect(() => {
    if (!isAdmin) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [isAdmin]);

  if (initialContentLoading && !isAdmin) return <Loader label="Loading Lé Heaven Inn..." />;

  if (isAdmin) return <Admin />;

  const displayedAddress = !contact.address || contact.address === 'Add your address here'
    ? defaults.contact.address
    : contact.address;
  const displayedPhone = !contact.phone || contact.phone === 'Add your phone number here'
    ? defaults.contact.phone
    : contact.phone;
  const displayedEmail = !contact.email || contact.email === 'Add your email here'
    ? defaults.contact.email
    : contact.email;
  const displayContact = {
    ...contact,
    address: displayedAddress,
    phone: displayedPhone,
    email: displayedEmail,
    mapEmbed: contact.mapEmbed || defaults.contact.mapEmbed,
    mapLink: contact.mapLink || defaults.contact.mapLink,
  };
  const phoneNumbers = displayContact.phone.split(',').map((value) => {
    const number = value.trim();
    const digits = number.replace(/\D/g, '');
    const nationalDigits = digits.startsWith('91') ? digits.slice(2) : digits;
    return {
      display: number.startsWith('+91') ? number : '+91 ' + number,
      href: 'tel:+91' + nationalDigits,
    };
  });

  return (
    <>
      <nav>
        <a className="nav-brand" href="#home">
          <img src="/logo.jpeg" alt="Lé Heaven Inn home" />
          <span className="nav-brand-copy"><strong>Lé Heaven Inn</strong><small>Eco-Friendly Villa</small></span>
        </a>
        <button className={`toggle ${open ? 'open' : ''}`} aria-label={open ? 'Close menu' : 'Open menu'} aria-controls="site-menu" aria-expanded={open} onClick={() => setOpen(!open)}>
          <span aria-hidden="true" />
          <span aria-hidden="true" />
          <span aria-hidden="true" />
        </button>
        <ul id="site-menu" className={open ? 'open' : ''}>
          {menu.map(([id, label]) => <li key={id}><a href={'#' + id} className={active === id ? 'on' : ''} onClick={() => setOpen(false)}>{label}</a></li>)}
          <li><a className="cta" href="#rooms" onClick={() => setOpen(false)}>Book now</a></li>
        </ul>
      </nav>
      {isVisible && (
        <div className="offer-modal" role="presentation">
          <div className="offer-dialog" role="dialog" aria-modal="true" aria-label={offer.title || 'Special offer'}>
            <button className="offer-modal-close" type="button" aria-label="Close offer" onClick={() => {
              closeOffer();
            }}>×</button>
            <img src={offer.image} alt={offer.title || 'Special offer'} />
            {(offer.title || offer.description) && <div className="offer-dialog-copy">
              {offer.title && <h2>{offer.title}</h2>}
              {offer.description && <p>{offer.description}</p>}
            </div>}
          </div>
        </div>
      )}
          <Hero slides={content.heroImages || defaults.heroImages} />
          <section id="facilities" className="wrap facilities-section">
            <div className="facilities-heading">
              <p>Everything for a comfortable stay</p>
              <h2>Facilities at Lé Heaven Inn</h2>
              <span>Thoughtful essentials for relaxed family stays, quiet mornings and easy evenings.</span>
            </div>
            <ul className="facilities">
              {facilities.map(([name, text], index) => (
                <li key={name} className="facility-reveal" style={{ '--delay': `${index * 90}ms` }}>
                  <span className="facility-icon"><FacilityIcon name={name} /></span>
                  <h3>{name}</h3>
                  <p>{text}</p>
                </li>
              ))}
            </ul>
          </section>
          <section className="wrap home-section">
            <div className="home-image">
              <Photo name="villa" alt="Villa exterior" src={displayImages.home || defaults.images.home} />
              <span>Private villa • Pondicherry</span>
            </div>
            <div className="home-card">
              <p className="home-kicker">Stay your way</p>
              <h2>Make yourself at home</h2>
              <p>Slow down, share a meal and enjoy the calm. Choose the room that suits your group, then settle into your own quiet space.</p>
              <ul className="home-features">
                <li>Private villa stay</li>
                <li>Family & group friendly</li>
                <li>Easy online booking</li>
              </ul>
              <a className="cta" href="#rooms">Explore rooms</a>
            </div>
          </section>
          <section id="rooms">
            <div className="wrap"><h2>Rooms and booking</h2></div>
            <Rooms contact={displayContact} roomImages={displayImages.rooms || defaults.images.rooms} />
          </section>
          <section id="gallery" className="wrap gallery-section">
            <div className="gallery-heading">
              <p>Inside Lé Heaven Inn</p>
              <h2>Explore our gallery</h2>
              <span>Warm interiors, calm spaces and private moments — see the villa before you arrive.</span>
            </div>
            <Gallery images={displayImages.gallery || defaults.images.gallery} />
          </section>
          <footer id="contact">
            <div className="footer-grid">
              <div className="footer-brand">
                <img src="/logo.jpeg" alt="Lé Heaven Inn" />
                <p>Private villa stay near Serenity Beach, Pondicherry.</p>
                <span>Quiet mornings • Calm evenings • Your own space</span>
              </div>
              <div className="footer-contact">
                <p className="footer-kicker">Contact Lé Heaven Inn</p>
                <h2>Plan your stay</h2>
                <address>{displayedAddress}</address>
                <a className="footer-map" href={displayContact.mapLink} target="_blank" rel="noreferrer">
                  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5Z"/></svg>
                  Open in Google Maps
                </a>
                <div className="contact-actions">
                  {phoneNumbers.map((phone) => (
                    <a key={phone.href} className="contact-action" href={phone.href}>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h4l2 5-3 2a15 15 0 0 0 6 6l2-3 5 2v4c0 1.1-.9 2-2 2A18 18 0 0 1 3 5c0-1.1.9-2 2-2Z"/></svg>
                      <span><small>Call us</small>{phone.display}</span>
                    </a>
                  ))}
                  <a className="contact-action" href={'mailto:' + displayContact.email}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3V5Zm0 1 9 7 9-7"/></svg>
                    <span><small>Email us</small>{displayContact.email}</span>
                  </a>
                </div>
              </div>
              <div className="footer-links">
                <h3>Explore</h3>
                {menu.map(([id, label]) => <a key={id} href={'#' + id}>{label}</a>)}
                <a className="footer-book" href="#rooms">Book now</a>
              </div>
            </div>
            <div className="footer-bottom">
              <span>© {new Date().getFullYear()} Lé Heaven Inn. All rights reserved. Developed by <a className="developer-credit-link" href="https://patchaiyappan-portfolio-vite.vercel.app/" target="_blank" rel="noopener noreferrer">Patchaiyappan Kannan<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9" /></svg></a>.</span>
              <span>Lé Heaven Inn • Pondicherry</span>
            </div>
          </footer>
          <a
            className="whatsapp-float"
            href="https://wa.me/919600201004?text=Hello%20Heaven%20Villa%2C%20I%20would%20like%20to%20know%20more%20about%20your%20stay."
            target="_blank"
            rel="noreferrer"
            aria-label="Chat with Lé Heaven Inn on WhatsApp"
          >
            <svg viewBox="0 0 32 32" aria-hidden="true">
              <path d="M16 3A13 13 0 0 0 5.1 22.8L3 29l6.4-2A13 13 0 1 0 16 3Zm0 23.7a10.7 10.7 0 0 1-5.5-1.5l-.4-.2-3.8 1.2 1.2-3.7-.3-.4A10.7 10.7 0 1 1 16 26.7Zm5.9-8c-.3-.2-1.9-.9-2.2-1-.3-.1-.5-.2-.7.2-.2.3-.8 1-.9 1.2-.2.2-.3.2-.6.1-.3-.2-1.3-.5-2.5-1.6-.9-.8-1.6-1.8-1.8-2.1-.2-.3 0-.5.1-.7l.5-.6.3-.5c.1-.2 0-.4 0-.6l-1-2.4c-.3-.7-.6-.6-.8-.6h-.7c-.2 0-.6.1-.9.4-.3.3-1.2 1.2-1.2 2.9s1.2 3.4 1.4 3.6c.2.2 2.4 3.7 5.9 5.2.8.4 1.5.6 2 .7.8.3 1.6.2 2.2.1.7-.1 1.9-.8 2.2-1.5.3-.7.3-1.3.2-1.5-.1-.1-.3-.2-.6-.4Z"/>
            </svg>
          </a>
    </>
  );
}
