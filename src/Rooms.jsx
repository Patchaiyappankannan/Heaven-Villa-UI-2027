import { useEffect, useState } from 'react';
import { getAvailability, getRooms } from './api';
import Booking from './Booking.jsx';

const fallbackRoomImage = (name) => ({
  villa: '/photos/villa.jpg',
  'mezzanine room': '/photos/mezzanine-room.png',
  'mezzanine rooms': '/photos/mezzanine-room.png',
  room: '/photos/room.png',
  rooms: '/photos/room.png',
}[String(name).trim().toLowerCase()] || '/photos/villa.jpg');

export default function Rooms({ contact, roomImages }) {
  const [rooms, setRooms] = useState([]);
  const [status, setStatus] = useState('Loading rooms…');
  const [quantities, setQuantities] = useState({});
  const [lastSelectedId, setLastSelectedId] = useState(null);
  const [dates, setDates] = useState({ from: '', to: '' });
  const [availabilityByRoom, setAvailabilityByRoom] = useState({});
  const [availabilityLoadingState, setAvailabilityLoadingState] = useState(false);
  const [availabilityResultKey, setAvailabilityResultKey] = useState('');
  const [availabilityError, setAvailabilityError] = useState('');
  const [quantityMessage, setQuantityMessage] = useState({});
  const mapEmbedUrl = contact.mapEmbed || 'https://maps.google.com/maps?width=100%25&height=600&hl=en&q=13.0449408,80.1964032&t=&z=17&ie=UTF8&iwloc=B&output=embed';
  const deluxeCount = rooms.find((room) => Number(room.id) === 2)?.capacity ?? 0;
  const classicCount = rooms.find((room) => Number(room.id) === 3)?.capacity ?? 0;
  const datesValid = dates.from && dates.to && dates.to > dates.from;
  const availabilityKey = `${dates.from}|${dates.to}`;
  const availabilityLoading = Boolean(datesValid &&
    (availabilityLoadingState || availabilityResultKey !== availabilityKey));
  const selectedRooms = rooms.filter((room) => Number(quantities[room.id]) > 0)
    .map((room) => ({ ...room, quantity: Number(quantities[room.id]) }));
  const maximumFor = (room) => datesValid
    ? Number(availabilityByRoom[room.id]?.available || 0)
    : room.capacity;
  const changeQuantity = (id, quantity) => {
    const room = rooms.find((item) => String(item.id) === String(id));
    if (!room) return;
    if (quantity === '') return;
    const maximum = maximumFor(room);
    const requested = Number(quantity);
    if (!Number.isFinite(requested)) return;
    const next = requested <= 0 ? 0 : Math.min(Math.max(1, Math.floor(requested)), maximum);
    setQuantityMessage((current) => ({
      ...current,
      [id]: requested > maximum && maximum > 0 ? `Only ${maximum} rooms available` : '',
    }));
    setQuantities((current) => ({ ...current, [id]: next }));
    if (next > 0) setLastSelectedId(id);
  };

  useEffect(() => {
    getRooms()
      .then((list) => { setRooms(list); setStatus(list.length ? '' : 'No rooms listed yet.'); })
      .catch(() => setStatus('Rooms could not be loaded. Check that the server is running, then refresh.'));
  }, []);

  useEffect(() => {
    if (!datesValid || !rooms.length) {
      setAvailabilityByRoom({});
      setAvailabilityError('');
      setAvailabilityLoadingState(false);
      setAvailabilityResultKey('');
      return;
    }
    let cancelled = false;
    setAvailabilityByRoom({});
    setAvailabilityLoadingState(true);
    setAvailabilityResultKey('');
    setAvailabilityError('');
    Promise.all(rooms.map((room) => getAvailability(room.id, dates.from, dates.to)
      .then((result) => [room.id, result])
      .catch(() => [room.id, null])))
      .then((rows) => {
        if (cancelled) return;
        const availability = Object.fromEntries(rows);
        setAvailabilityByRoom(availability);
        setAvailabilityResultKey(availabilityKey);
        setAvailabilityError(rows.some(([, result]) => !result) ? 'Could not check availability.' : '');
        setAvailabilityLoadingState(false);
        setQuantities((current) => {
          const next = { ...current };
          for (const room of rooms) {
            const available = availability[room.id]?.available;
            if (Number(available) > 0 && Number(next[room.id]) > Number(available)) {
              next[room.id] = Number(available);
            }
          }
          return next;
        });
      });
    return () => { cancelled = true; };
  }, [rooms.map((room) => room.id).join(','), dates.from, dates.to, datesValid, availabilityKey]);

  return (
    <>
      <main className="booking-layout">
        <section aria-label="Rooms">
          {status && <p className="room-status">{status}</p>}
          {rooms.map((room) => (
            <article key={room.id} className={Number(quantities[room.id]) > 0 ? 'room-card active' : 'room-card'}>
              <div className="room-photo">
                <img src={roomImages?.[room.id] || fallbackRoomImage(room.name)} alt={room.name} />
                <span>{Number(quantities[room.id]) > 0 ? 'Selected' : 'Lé Heaven Inn'}</span>
              </div>
              <div className="room-info">
                <p className="room-kicker">Private accommodation</p>
                <h2>{room.name}</h2>
                <p>{room.about || 'A comfortable private stay at Lé Heaven Inn for your family or group.'}</p>
                <div className="room-benefits"><span>Pay at hotel</span><span>Private stay</span><span>Easy booking</span></div>
                <div className="room-bottom">
                  <div><small>From</small><strong>₹{room.price.toLocaleString('en-IN')} <em>/ night</em></strong></div>
                  <div className="room-quantity">
                    <span className="room-quantity-label">Rooms</span>
                    <button type="button" aria-label={`Decrease ${room.name} rooms`} disabled={availabilityLoading || maximumFor(room) < 1 || Number(quantities[room.id]) <= 1} onClick={() => changeQuantity(room.id, Number(quantities[room.id]) - 1)}>−</button>
                    <span className="room-quantity-value">
                      {Number(quantities[room.id]) > 0
                        ? <input aria-label={`${room.name} room count`} type="number" min="1" max={maximumFor(room)} step="1" value={quantities[room.id]} disabled={availabilityLoading || maximumFor(room) < 1} onChange={(e) => changeQuantity(room.id, e.target.value)} />
                        : 0}
                    </span>
                    <button type="button" aria-label={`Increase ${room.name} rooms`} disabled={availabilityLoading || maximumFor(room) < 1 || Number(quantities[room.id]) >= maximumFor(room)} onClick={() => changeQuantity(room.id, Number(quantities[room.id] || 0) + 1)}>+</button>
                    {Number(quantities[room.id]) > 0 && <button type="button" onClick={() => changeQuantity(room.id, 0)}>Remove</button>}
                    {datesValid && availabilityByRoom[room.id]?.available === 0 && <span className="room-sold-out">Sold out</span>}
                    {quantityMessage[room.id] && <span className="room-quantity-message" role="status">{quantityMessage[room.id]}</span>}
                  </div>
                </div>
              </div>
            </article>
          ))}
        </section>
        <aside className="booking-panel">
          {selectedRooms.length ? <Booking
            selectedRooms={selectedRooms}
            lastSelectedId={lastSelectedId}
            onQuantityChange={changeQuantity}
            dates={dates}
            onDatesChange={setDates}
            availabilityByRoom={availabilityByRoom}
            availabilityLoading={availabilityLoading}
            availabilityError={availabilityError}
          /> : (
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
      <section className="property-details" aria-labelledby="property-details-title">
        <div>
          <p className="map-kicker">Property details</p>
          <h2 id="property-details-title">A 4BHK villa for the whole family</h2>
          <p>Book the whole villa or choose individual rooms. The villa has {deluxeCount} Deluxe rooms and {classicCount} Classic rooms.</p>
        </div>
        <div className="property-detail-grid">
          <article><h3>Deluxe</h3><p>Rs. 3500 per room per night for a couple, with swimming pool access.</p></article>
          <article><h3>Classic</h3><p>Rs. 2500 per room per night for a couple.</p></article>
          <article><h3>Whole villa</h3><p>Maximum 18 guests per whole-villa unit. Book the complete 4BHK villa.</p></article>
          <article><h3>Included comforts</h3><p>Extra beds and dental kits are provided.</p></article>
          <article><h3>Pool timing</h3><p>Swimming pool is closed from 9 PM to 9 AM.</p></article>
        </div>
      </section>
      <section className="map-section" aria-labelledby="map-title">
        <div className="map-heading">
          <p className="map-kicker">Location</p>
          <h2 id="map-title">Find Lé Heaven Inn</h2>
          <p>Universal Farm House, 7th Cross, Edayanchavadi Road, Auroville, Pondicherry 605101.</p>
        </div>
        <div className="map-layout">
          <div className="map-info">
            <p className="map-info-label">Lé Heaven Inn • Pondicherry</p>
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
                <strong>Lé Heaven Inn address</strong>
                <p>{contact.address}</p>
              </div>
            </div>
          </div>
          <div className="map-frame">
            <iframe
              title="Lé Heaven Inn location on Google Maps"
              src={mapEmbedUrl}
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
