import { useState } from 'react';
import * as defaults from './content';

const API = import.meta.env.VITE_API_URL;
const tabs = ['Dashboard', 'Bookings', 'Rooms', 'Website content'];
const iso = (d) => String(d).split('/').reverse().join('-');
const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');

export default function Admin() {
  const [password, setPassword] = useState('');
  const [data, setData] = useState(null);
  const [tab, setTab] = useState(tabs[0]);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [confirm, setConfirm] = useState('');

  async function call(path, method = 'GET', body) {
    const res = await fetch(API + path, {
      method,
      headers: { 'Content-Type': 'application/json', 'x-admin-password': password },
      body: body && JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error);
    return json;
  }
  async function load() {
    const [orders, rooms, content] = await Promise.all([call('/admin/orders'), call('/admin/rooms'), call('/content')]);
    const c = content || defaults;
    setData({ orders, ...rooms, contact: c.contact, facilities: c.facilities.map((f) => f.join(' | ')).join('\n') });
  }
  const run = async (action, done = '') => {
    try { await action(); await load(); setMessage(done); setConfirm(''); }
    catch (e) { setMessage(e.message); }
  };

  if (!data) return (
    <form className="panel login" onSubmit={(e) => { e.preventDefault(); run(async () => {}); }}>
      <img src="/logo.jpeg" alt="Lé Heaven Inn" />
      <h2>Admin login</h2>
      <label>Password<input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} /></label>
      <button>Log in</button>
      <p role="alert">{message}</p>
    </form>
  );

  const remove = (path) => confirm === path
    ? <><button type="button" onClick={() => run(() => call(path, 'DELETE'), 'Deleted')}>Yes, delete</button> <button type="button" onClick={() => setConfirm('')}>Keep</button></>
    : <button type="button" onClick={() => setConfirm(path)}>Delete</button>;

  const today = new Date().toLocaleDateString('en-CA');
  const upcoming = data.orders.filter((o) => iso(o.CUS_FROMDATE) >= today);
  const list = tab === 'Dashboard' ? upcoming
    : data.orders.filter((o) => `${o.CUS_NAME} ${o.CUS_MOB}`.toLowerCase().includes(search.toLowerCase()));

  function saveRoom(e, room) {
    e.preventDefault();
    const form = e.target;
    const changed = Object.fromEntries([...new FormData(form)].filter(([k, v]) => v !== String(room?.[k] ?? '')));
    run(async () => {
      await call(room ? `/admin/rooms/${room._id}` : '/admin/rooms', room ? 'PUT' : 'POST', changed);
      if (!room) form.reset();
    }, 'Room saved');
  }
  const saveContent = (e) => {
    e.preventDefault();
    const facilities = data.facilities.split('\n').filter((l) => l.trim())
      .map((l) => { const [name, ...rest] = l.split('|'); return [name.trim(), rest.join('|').trim()]; });
    run(() => call('/admin/content', 'PUT', { facilities, contact: data.contact }), 'Website updated');
  };

  return (
    <div className="shell">
      <aside className="side">
        <img src="/logo.jpeg" alt="Lé Heaven Inn" />
        {tabs.map((t) => <button key={t} className={t === tab ? 'on' : ''} onClick={() => { setTab(t); setMessage(''); }}>{t}</button>)}
        <a href="/#home">View website</a>
        <button onClick={() => { setData(null); setPassword(''); }}>Log out</button>
      </aside>
      <main className="admin">
        <h2>{tab}</h2>
        <p role="status">{message}</p>
        {tab === 'Dashboard' && (
          <div className="stats">
            {[['All bookings', data.orders.length], ['Upcoming', upcoming.length],
              ['Check-in today', upcoming.filter((o) => iso(o.CUS_FROMDATE) === today).length],
              ['Booked value', money(data.orders.reduce((s, o) => s + Number(o.CUS_TOTALAMT || 0), 0))]]
              .map(([l, v]) => <div key={l} className="panel">{l}<h2>{v}</h2></div>)}
          </div>
        )}
        {tab === 'Bookings' && <input aria-label="Search bookings" placeholder="Search name or mobile" value={search} onChange={(e) => setSearch(e.target.value)} />}
        {(tab === 'Dashboard' || tab === 'Bookings') && (
          <div className="scroll panel">
            <table>
              <thead><tr>{['Guest', 'Mobile', 'Room', 'Check-in', 'Check-out', 'Total', ''].map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>{list.map((o) => (
                <tr key={o._id}>
                  <td>{o.CUS_NAME}</td><td>{o.CUS_MOB}</td><td>{o.CUS_ROOMTYPE}</td>
                  <td>{o.CUS_FROMDATE}</td><td>{o.CUS_TODATE}</td><td>{money(o.CUS_TOTALAMT)}</td>
                  <td>{remove('/admin/orders/' + o._id)}</td>
                </tr>
              ))}</tbody>
            </table>
            {!list.length && <p>No bookings found.</p>}
          </div>
        )}
        {tab === 'Rooms' && [...data.rooms, null].map((room) => (
          <form key={room ? JSON.stringify(room) : 'new'} className="panel grid" onSubmit={(e) => saveRoom(e, room)}>
            <h3>{room ? `Room ${room._id}` : 'Add a room'}</h3>
            {data.columns.map((c) => <label key={c}>{c}<input name={c} defaultValue={room?.[c] ?? ''} /></label>)}
            <div><button>{room ? 'Save changes' : 'Add room'}</button> {room && remove('/admin/rooms/' + room._id)}</div>
          </form>
        ))}
        {tab === 'Website content' && (
          <form className="panel grid" onSubmit={saveContent}>
            <label>Facilities (one per line: name | description)
              <textarea rows="8" value={data.facilities} onChange={(e) => setData({ ...data, facilities: e.target.value })} />
            </label>
            {Object.keys(defaults.contact).map((k) => (
              <label key={k}>{k}<input value={data.contact[k] || ''} onChange={(e) => setData({ ...data, contact: { ...data.contact, [k]: e.target.value } })} /></label>
            ))}
            <button>Save website</button>
          </form>
        )}
      </main>
    </div>
  );
}
