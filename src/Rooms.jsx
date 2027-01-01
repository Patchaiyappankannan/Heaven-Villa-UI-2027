import { useEffect, useState } from 'react';
import { getRooms } from './api';
import Booking from './Booking.jsx';

const roomImage = (name) => ({
  villa: '/photos/villa.jpg',
  'mezzanine room': '/photos/mezzanine-room.png',
  'mezzanine rooms': '/photos/mezzanine-room.png',
  room: '/photos/room.png',
  rooms: '/photos/room.png',
}[String(name).trim().toLowerCase()] || '/photos/villa.jpg');

export default function Rooms({ contact }) {
  const [rooms, setRooms] = useState([]);
  const [status, setStatus] = useState('Loading rooms…');
  const [selected, setSelected] = useState(null);
  const mapAddress = '11, 3rd Cross Extension, MGR Nagar, Chinnamudaliyar Chavady, Kottakuppam, Tamil Nadu 605104';

  useEffect(() => {
    getRooms()
      .then((list) => { setRooms(list); setStatus(list.length ? '' : 'No rooms listed yet.'); })
      .catch(() => setStatus('Rooms could not be loaded. Check that the server is running, then refresh.'));
  }, []);

  return (
    <>
      <main className="booking-layout">
        <section aria-label="Rooms">
          {status && <p className="room-status">{status}</p>}
          {rooms.map((room) => (
            <article key={room.id} className={selected?.id === room.id ? 'room-card active' : 'room-card'}>
              <div className="room-photo">
                <img src={roomImage(room.name)} alt={room.name} />
                <span>{selected?.id === room.id ? 'Selected' : 'Heaven Villa'}</span>
              </div>
              <div className="room-info">
                <p className="room-kicker">Private accommodation</p>
                <h2>{room.name}</h2>
                <p>{room.about || 'A comfortable private stay at Heaven Villa for your family or group.'}</p>
                <div className="room-benefits"><span>Pay at hotel</span><span>Private stay</span><span>Easy booking</span></div>
                <div className="room-bottom">
                  <div><small>From</small><strong>₹{room.price.toLocaleString('en-IN')} <em>/ night</em></strong></div>
                  <button onClick={() => setSelected(room)}>{selected?.id === room.id ? 'Selected' : 'Select room'}</button>
                </div>
              </div>
            </article>
          ))}
        </section>
        <aside className="booking-panel">
          {selected ? <Booking key={selected.id} room={selected} /> : (
            <div className="booking-empty">
              <span aria-hidden="true">✓</span>
              <p className="room-kicker">Simple booking</p>
              <h2>Choose your room</h2>
              <p>Select a room to see dates, guests, room count and your total.</p>
              <div><small>1</small> Select room</div>
              <div><small>2</small> Choose dates</div>
              <div><small>3</small> Confirm booking</div>
            </div>
          )}
        </aside>
      </main>
      <section className="map-section" aria-labelledby="map-title">
        <div className="map-heading">
          <p className="map-kicker">Location</p>
          <h2 id="map-title">Find Heaven Villa</h2>
          <p>Peaceful stay near Serenity Beach, Kottakuppam.</p>
        </div>
        <div className="map-layout">
          <div className="map-info">
            <p className="map-info-label">Heaven Villa • Pondicherry</p>
            <h3>A peaceful location on the ECR side</h3>
            <p>Conveniently located in Kottakuppam, close to the coast and Serenity Beach.</p>
            <div className="location-tags">
              <span>ECR side</span>
              <span>~1–1.8 km from Serenity Beach</span>
            </div>
            <div className="address-card">
              <span className="address-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5Z"/></svg>
              </span>
              <div>
                <strong>Heaven Villa address</strong>
                <p>{contact.address}</p>
              </div>
            </div>
          </div>
          <div className="map-frame">
            <iframe
              title="Heaven Villa location on Google Maps"
              src={'https://www.google.com/maps?q=' + encodeURIComponent(mapAddress) + '&output=embed'}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </div>
      </section>
    </>
  );
}
