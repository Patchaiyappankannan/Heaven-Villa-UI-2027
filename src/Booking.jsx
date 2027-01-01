import { useState } from 'react';
import { checkAvailability, createOrder } from './api';

// DB-la dates dd/mm/yyyy; availability check-ku yyyy-mm-dd
const dmy = (iso) => iso.split('-').reverse().join('/');
const today = new Date().toLocaleDateString('en-CA');

export default function Booking({ room }) {
  const [f, setF] = useState({ name: '', email: '', mobile: '', from: '', to: '', rooms: 1, adults: 2, children: 0 });
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const nights = f.from && f.to ? Math.round((new Date(f.to) - new Date(f.from)) / 86400000) : 0;
  const perDay = room.price * Number(f.rooms);
  const total = perDay * Math.max(nights, 0);

  const field = (key, label, props) => (
    <label>
      {label}
      <input required value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} {...props} />
    </label>
  );

  async function submit(e) {
    e.preventDefault();
    if (nights < 1) return setMessage('Check-out must be after check-in.');
    setBusy(true);
    setMessage('');
    try {
      const { bookingArray } = await checkAvailability({
        CUS_ROOMTYPE: room.id, CUS_FROMDATE: f.from, CUS_TODATE: f.to,
      });
      if (bookingArray.length) return setMessage('Already booked for these dates. Try other dates.');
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
      {field('rooms', 'Rooms', { type: 'number', min: 1 })}
      {field('adults', 'Adults', { type: 'number', min: 1 })}
      {field('children', 'Children', { type: 'number', min: 0 })}
      <p>{nights > 0 ? `${nights} night(s), total ₹${total.toLocaleString('en-IN')}. Pay at the hotel.` : 'Choose dates to see the total.'}</p>
      <button disabled={busy || done}>{busy ? 'Booking…' : done ? 'Booked' : 'Book now'}</button>
      <p role="status">{message}</p>
    </form>
  );
}
