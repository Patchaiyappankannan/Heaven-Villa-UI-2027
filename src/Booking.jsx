import { useEffect, useState } from 'react';
import { checkAvailability, createOrder, getAvailability } from './api';

// DB-la dates dd/mm/yyyy; availability check-ku yyyy-mm-dd
const dmy = (iso) => iso.split('-').reverse().join('/');
const today = new Date().toLocaleDateString('en-CA');
const upiId = import.meta.env.VITE_UPI_ID;

export default function Booking({ selectedRooms, lastSelectedId, onQuantityChange }) {
  const [f, setF] = useState({ name: '', email: '', mobile: '', from: '', to: '', rooms: 1, adults: 2, children: 0 });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');

  const nights = f.from && f.to ? Math.round((new Date(f.to) - new Date(f.from)) / 86400000) : 0;
  const totalCapacity = selectedRooms.reduce((sum, room) => {
    const maxAdults = Number(room.id) === 2 ? 4 : Number(room.id) === 3 ? 3 : 4;
    return sum + room.quantity * maxAdults;
  }, 0);
  const total = selectedRooms.reduce((sum, room) => sum + room.quantity * room.price, 0) * Math.max(nights, 0);
  const roomCount = selectedRooms.reduce((sum, room) => sum + room.quantity, 0);
  const datesValid = f.from && f.to && nights >= 1;
  const [availabilityByRoom, setAvailabilityByRoom] = useState({});
  const availabilityLoading = datesValid && selectedRooms.some((room) => availabilityByRoom[room.id] === undefined);
  const soldOut = datesValid && selectedRooms.some((room) => availabilityByRoom[room.id]?.available === 0);

  useEffect(() => {
    if (!datesValid) {
      setAvailabilityByRoom({});
      setAvailabilityError('');
      return;
    }
    let cancelled = false;
    setAvailabilityByRoom({});
    setAvailabilityError('');
    Promise.all(selectedRooms.map((room) => getAvailability(room.id, f.from, f.to)
      .then((result) => [room.id, result])
      .catch(() => [room.id, null])))
      .then((rows) => {
        if (!cancelled) {
          setAvailabilityByRoom(Object.fromEntries(rows));
          setAvailabilityError(rows.some(([, result]) => !result) ? 'Could not check availability.' : '');
        }
      });
    return () => { cancelled = true; };
  }, [selectedRooms.map((room) => room.id).join(','), f.from, f.to, datesValid]);

  useEffect(() => {
    setF((current) => current.rooms === roomCount ? current : { ...current, rooms: roomCount });
  }, [roomCount]);

  useEffect(() => {
    const adults = Number(f.adults);
    if (!Number.isInteger(adults) || adults < 1 || !selectedRooms.length) return;
    if (totalCapacity >= adults) return;
    const targetId = lastSelectedId && selectedRooms.some((room) => String(room.id) === String(lastSelectedId))
      ? lastSelectedId
      : selectedRooms[selectedRooms.length - 1].id;
    const target = selectedRooms.find((room) => String(room.id) === String(targetId));
    const maxAdults = Number(target.id) === 2 ? 4 : Number(target.id) === 3 ? 3 : 4;
    const needed = Math.ceil((adults - totalCapacity) / maxAdults);
    onQuantityChange(target.id, target.quantity + needed);
  }, [f.adults, selectedRooms, totalCapacity, lastSelectedId, onQuantityChange]);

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
    if (!Number.isInteger(roomCount) || roomCount < 1) {
      return setMessage('Select at least one room.');
    }
    if (!Number.isInteger(guestCount) || guestCount < 1 || guestCount > totalCapacity) {
      return setMessage('Selected rooms capacity is too low. Add more rooms for all guests.');
    }
    setBusy(true);
    setMessage('');
    try {
      const checks = await Promise.all(selectedRooms.map((room) => checkAvailability({
        CUS_ROOMTYPE: room.id, CUS_FROMDATE: f.from, CUS_TODATE: f.to, CUS_NOOFROOMS: room.quantity,
      })));
      if (checks.some(({ available }) => !available)) return setMessage('Not enough rooms available for these dates. Try other dates.');
      await createOrder({
        CUS_NAME: f.name, CUS_EMAIL: f.email, CUS_MOB: f.mobile,
        CUS_FROMDATE: dmy(f.from), CUS_TODATE: dmy(f.to),
        CUS_NOOFADULT: Number(f.adults), CUS_NOOFCHILDREN: Number(f.children),
        CUS_TOTALAMT: total,
        CREATED_DATE: dmy(today), CUS_PAYMENTID: 'PAY_AT_HOTEL', CUS_NOOFDAYS: nights,
        items: selectedRooms.map((room) => ({ CUS_ROOMTYPE: room.id, CUS_NOOFROOMS: room.quantity })),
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
      <h2>Book selected rooms</h2>
      {selectedRooms.map((room) => <p key={room.id}>{room.name}: {room.quantity}</p>)}
      {field('name', 'Name')}
      {field('email', 'Email', {
        type: 'email',
        pattern: '[^\\s@]+@[^\\s@]+\\.[^\\s@]+',
        title: 'Enter a valid email address',
      })}
      {field('mobile', 'Mobile', { type: 'tel', pattern: '[0-9]{10}', title: '10 digit number' })}
      {field('from', 'Check-in', { type: 'date', min: today })}
      {field('to', 'Check-out', { type: 'date', min: f.from || today })}
      {field('rooms', 'Rooms', { type: 'number', min: 1, readOnly: true })}
      {field('adults', 'Adults', { type: 'number', min: 1 })}
      {field('children', 'Children', { type: 'number', min: 0 })}
      <div className="booking-limits">
        <p><strong>Room capacity</strong>: {totalCapacity} adults across selected rooms.</p>
      </div>
      <div className="upi-payment">
        <p><strong>UPI payment details</strong></p>
        <p>UPI ID: <code>{upiId}</code></p>
        <img src="/upi-scanner.png" alt="UPI scanner" />
      </div>
      <p>{nights > 0 ? `${nights} night(s), total ₹${total.toLocaleString('en-IN')}. Pay at the hotel.` : 'Choose dates to see the total.'}</p>
      {datesValid && availabilityLoading && <p role="status">Checking availability…</p>}
      {datesValid && availabilityError && <p role="status">{availabilityError}</p>}
      <button disabled={busy || done || availabilityLoading || soldOut || (datesValid && selectedRooms.some((room) => !availabilityByRoom[room.id]))}>{busy ? 'Booking…' : done ? 'Booked' : 'Book now'}</button>
      <p role="status">{message}</p>
    </form>
  );
}
