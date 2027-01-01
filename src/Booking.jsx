import { useEffect, useState } from 'react';
import { checkAvailability, createOrder, getAvailability } from './api';

// DB-la dates dd/mm/yyyy; availability check-ku yyyy-mm-dd
const dmy = (iso) => iso.split('-').reverse().join('/');
const today = new Date().toLocaleDateString('en-CA');
const upiId = import.meta.env.VITE_UPI_ID;

export default function Booking({ room }) {
  const [f, setF] = useState({ name: '', email: '', mobile: '', from: '', to: '', rooms: 1, adults: 2, children: 0 });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [availability, setAvailability] = useState(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');

  const nights = f.from && f.to ? Math.round((new Date(f.to) - new Date(f.from)) / 86400000) : 0;
  const perDay = room.price * Number(f.rooms);
  const total = perDay * Math.max(nights, 0);
  const isVilla = Number(room.id) === 1;
  const maxRooms = isVilla ? 1 : Number(room.id) === 2 ? 3 : 2;
  const maxGuests = isVilla ? 18 : 2 * Number(f.rooms);
  const poolAccess = Number(room.id) === 2;
  const datesValid = f.from && f.to && nights >= 1;
  const availableCount = availability?.available;
  const soldOut = datesValid && availability && availableCount === 0;
  const hardMaxRooms = isVilla ? 1 : Number(room.id) === 2 ? 3 : 2;
  const roomsMax = availability ? availability.available : hardMaxRooms;

  useEffect(() => {
    if (!datesValid) {
      setAvailability(null);
      setAvailabilityError('');
      setAvailabilityLoading(false);
      return;
    }
    let cancelled = false;
    setAvailability(null);
    setAvailabilityLoading(true);
    setAvailabilityError('');
    getAvailability(room.id, f.from, f.to)
      .then((result) => {
        if (!cancelled) setAvailability(result);
      })
      .catch(() => {
        if (!cancelled) {
          setAvailability(null);
          setAvailabilityError('Could not check availability.');
        }
      })
      .finally(() => {
        if (!cancelled) setAvailabilityLoading(false);
      });
    return () => { cancelled = true; };
  }, [room.id, f.from, f.to, datesValid]);

  useEffect(() => {
    if (availability && availableCount > 0 && Number(f.rooms) > availableCount) {
      setF((current) => ({ ...current, rooms: availableCount }));
    }
  }, [availability, availableCount, f.rooms]);

  const field = (key, label, props) => (
    <label>
      {label}
      <input required value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} {...props} />
    </label>
  );

  async function submit(e) {
    e.preventDefault();
    if (nights < 1) return setMessage('Check-out must be after check-in.');
    const roomCount = Number(f.rooms);
    const guestCount = Number(f.adults) + Number(f.children);
    if (!Number.isInteger(roomCount) || roomCount < 1 || roomCount > maxRooms) {
      return setMessage(isVilla ? 'Whole villa booking requires one villa.' : `Choose up to ${maxRooms} rooms.`);
    }
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > maxGuests) {
      return setMessage(isVilla ? 'Whole villa allows up to 18 guests.' : `This booking allows up to ${maxGuests} guests.`);
    }
    setBusy(true);
    setMessage('');
    try {
      const { available } = await checkAvailability({
        CUS_ROOMTYPE: room.id, CUS_FROMDATE: f.from, CUS_TODATE: f.to, CUS_NOOFROOMS: roomCount,
      });
      if (!available) return setMessage('Not enough rooms available for these dates. Try other dates.');
      await createOrder({
        CUS_NAME: f.name, CUS_EMAIL: f.email, CUS_MOB: f.mobile, CUS_ROOMTYPE: room.id,
        CUS_FROMDATE: dmy(f.from), CUS_TODATE: dmy(f.to), CUS_NOOFROOMS: Number(f.rooms),
        CUS_NOOFADULT: Number(f.adults), CUS_NOOFCHILDREN: Number(f.children),
        CUS_AMTPERROOM: room.price, CUS_AMTPERDAY: perDay, CUS_TOTALAMT: total,
        CREATED_DATE: dmy(today), CUS_PAYMENTID: 'PAY_AT_HOTEL', CUS_NOOFDAYS: nights,
      });
      setDone(true);
      setMessage(`Booked. A confirmation was sent to ${f.email}.`);
    } catch (err) {
      // Booking save aagi email mattum fail aagalaam: duplicate booking thavirkkanum
      if (err.message.startsWith('Error sending email')) {
        setDone(true);
        setMessage('Booking saved, but the confirmation email could not be sent.');
      } else {
        setMessage('Booking failed. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit}>
      <h2>Book {room.name}</h2>
      {field('name', 'Name')}
      {field('email', 'Email', { type: 'email' })}
      {field('mobile', 'Mobile', { type: 'tel', pattern: '[0-9]{10}', title: '10 digit number' })}
      {field('from', 'Check-in', { type: 'date', min: today })}
      {field('to', 'Check-out', { type: 'date', min: f.from || today })}
      {field('rooms', 'Rooms', { type: 'number', min: 1, max: Math.max(1, roomsMax), disabled: isVilla || availabilityLoading || soldOut })}
      {field('adults', 'Adults', { type: 'number', min: 1, max: maxGuests })}
      {field('children', 'Children', { type: 'number', min: 0, max: maxGuests })}
      <div className="booking-limits">
        <p><strong>{isVilla ? 'Whole villa limit' : 'Room guest limit'}</strong>: {isVilla ? 'Maximum 18 guests (adults + children).' : `Maximum 2 guests per room (${maxGuests} guests for ${f.rooms} room(s)).`}</p>
        <p><strong>Swimming pool</strong>: closed from 9 PM to 9 AM.{poolAccess ? ' Deluxe rooms include pool access.' : !isVilla ? ' Classic rooms do not include pool access.' : ''}</p>
      </div>
      <div className="upi-payment">
        <p><strong>UPI payment details</strong></p>
        <p>UPI ID: <code>{upiId}</code></p>
        <img src="/upi-scanner.png" alt="UPI scanner" />
      </div>
      <p>{nights > 0 ? `${nights} night(s), total ₹${total.toLocaleString('en-IN')}. Pay at the hotel.` : 'Choose dates to see the total.'}</p>
      {datesValid && availabilityLoading && <p role="status">Checking availability…</p>}
      {datesValid && availabilityError && <p role="status">{availabilityError}</p>}
      {datesValid && availability && availableCount === 0 && <p role="status"><strong>Sold out for these dates</strong></p>}
      {datesValid && availability && availableCount > 0 && <p role="status"><strong>{availableCount} of {availability.total} rooms available</strong></p>}
      <button disabled={busy || done || availabilityLoading || soldOut || (datesValid && !availability && !availabilityError)}>{busy ? 'Booking…' : done ? 'Booked' : 'Book now'}</button>
      <p role="status">{message}</p>
    </form>
  );
}
