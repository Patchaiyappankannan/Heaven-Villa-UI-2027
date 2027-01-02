import { useEffect, useState } from 'react';
import Swal from 'sweetalert2';
import * as defaults from './content';
import { apiUrl } from './apiUrl';
import Loader from './Loader.jsx';

const TOKEN_KEY = 'adminToken';
const tabs = ['Dashboard', 'Bookings', 'Rooms', 'Website content', 'Images'];
const iso = (d) => String(d).split('/').reverse().join('-');
const money = (n) => '₹' + Number(n || 0).toLocaleString('en-IN');
const tomorrowIso = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toLocaleDateString('en-CA');
};

function RoomSettingsCard({ room, isNew = false, onSave, onDelete }) {
  const [expanded, setExpanded] = useState(isNew);
  const [extraAllowed, setExtraAllowed] = useState(
    room?.EXTRA_ADULT_ALLOWED === true || Number(room?.EXTRA_ADULT_ALLOWED) === 1,
  );
  const name = room?.NAME || (room?._id === 1 ? 'Whole Villa' : room?._id === 2 ? 'Deluxe' : room?._id === 3 ? 'Classic' : 'New room');
  const price = room?.COST ?? '';
  const count = room?.ROOM_COUNT ?? 1;
  const maxAdults = room?.MAX_ADULTS ?? (room?._id === 3 ? 3 : 4);
  const extraCharge = room?.EXTRA_ADULT_CHARGE ?? 0;
  const maxExtra = room?.MAX_EXTRA_ADULTS ?? 1;

  return (
    <form className="room-settings-card" onSubmit={async (e) => {
      const saved = await onSave(e, room);
      if (saved && room) setExpanded(false);
    }}>
      <div className="room-settings-header">
        <div>
          <h3>{name}</h3>
          <p>₹{Number(price || 0).toLocaleString('en-IN')} / night · {count} rooms · max {maxAdults} adults</p>
        </div>
        {!isNew && <button type="button" className="room-edit-button" onClick={() => setExpanded(!expanded)}>{expanded ? 'Close' : 'Edit'}</button>}
      </div>
      {(expanded || isNew) && (
        <>
          <div className="room-settings-grid">
            <label>Name<input name="NAME" required defaultValue={room?.NAME || ''} /></label>
            <label>Price per night<input name="COST" type="number" min="1" required defaultValue={price} /></label>
            <label>Total rooms<input name="ROOM_COUNT" type="number" min="1" required defaultValue={count} /></label>
            <label>Max adults per room<input name="MAX_ADULTS" type="number" min="1" required defaultValue={maxAdults} /></label>
            <label className="offer-toggle">Extra adult allowed
              <input name="EXTRA_ADULT_ALLOWED" type="checkbox" value="true" checked={extraAllowed} onChange={(e) => setExtraAllowed(e.target.checked)} />
              <span className="offer-toggle-track"><span /></span>
            </label>
            {extraAllowed && <>
              <label>Extra adult charge / night<input name="EXTRA_ADULT_CHARGE" type="number" min="1" required defaultValue={extraCharge} /></label>
              <label>Max extra adults / room<input name="MAX_EXTRA_ADULTS" type="number" min="1" required defaultValue={maxExtra} /></label>
            </>}
          </div>
          <div className="room-settings-actions">
            <button>{isNew ? 'Add room' : 'Save changes'}</button>
            {room && <button type="button" className="delete-room-button" onClick={() => onDelete(room)}>Delete</button>}
          </div>
        </>
      )}
    </form>
  );
}

export default function Admin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [token, setToken] = useState('');
  const [sessionChecked, setSessionChecked] = useState(false);
  const [data, setData] = useState(null);
  const [tab, setTab] = useState(history.state?.adminTab || tabs[0]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [search, setSearch] = useState('');
  const [confirm, setConfirm] = useState('');
  const [uploadTarget, setUploadTarget] = useState('gallery');
  const [uploadFile, setUploadFile] = useState(null);
  const [availabilityFrom, setAvailabilityFrom] = useState(() => new Date().toLocaleDateString('en-CA'));
  const [availabilityTo, setAvailabilityTo] = useState(tomorrowIso);
  const [availabilityRows, setAvailabilityRows] = useState([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [addRoomOpen, setAddRoomOpen] = useState(false);
  const [bookingPage, setBookingPage] = useState(1);
  const [bookingRows, setBookingRows] = useState([]);
  const [bookingTotal, setBookingTotal] = useState(0);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [dashboardPage, setDashboardPage] = useState(1);
  const [dashboardRows, setDashboardRows] = useState([]);
  const [dashboardTotal, setDashboardTotal] = useState(0);
  const [dashboardStats, setDashboardStats] = useState({ allBookings: 0, upcoming: 0, checkInToday: 0, bookedValue: 0 });

  async function call(path, method = 'GET', body, authToken = token) {
    const res = await fetch(apiUrl(path), {
      method,
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + authToken },
      body: body && JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) {
      const err = new Error(json.error);
      err.status = res.status;
      throw err;
    }
    return json;
  }
  async function uploadImage() {
    if (!uploadFile) throw new Error('Choose an image');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(uploadFile.type)) throw new Error('Only JPG, PNG or WebP images are allowed');
    if (uploadFile.size > 5 * 1024 * 1024) throw new Error('Image must be 5 MB or smaller');
    const form = new FormData();
    form.append('file', uploadFile);
    const res = await fetch(apiUrl('/admin/upload'), {
      method: 'POST',
      headers: { 'Authorization': 'Bearer ' + token },
      body: form,
    });
    const json = await res.json();
    if (!res.ok) {
      const err = new Error(json.error);
      err.status = res.status;
      throw err;
    }
    const url = json.url.startsWith('http') ? json.url : apiUrl(json.url);
    const images = { ...(data.images || defaults.images) };
    let heroImages = [...(data.heroImages || defaults.heroImages)];
    let offer = { ...data.offer };
    if (uploadTarget === 'gallery') images.gallery = [...(images.gallery || []), url];
    else if (uploadTarget === 'hero') heroImages = [...heroImages, url];
    else if (uploadTarget === 'offerImage') offer = { ...offer, image: url };
    else if (uploadTarget.startsWith('room')) {
      images.rooms = { ...(images.rooms || defaults.images.rooms), [uploadTarget.slice(4)]: url };
    } else images[uploadTarget] = url;
    setData((current) => ({ ...current, images, heroImages, offer }));
    setUploadFile(null);
    setMessage('Image uploaded. Save website to publish.');
  }
  async function load(authToken = token) {
    const [stats, rooms, content] = await Promise.all([
      call('/admin/dashboard-stats', 'GET', undefined, authToken),
      call('/admin/rooms', 'GET', undefined, authToken),
      call('/content', 'GET', undefined, authToken),
    ]);
    setDashboardStats(stats);
    const c = content || defaults;
    const contact = { ...defaults.contact, ...(c.contact || {}) };
    setData({
      orders: [], ...rooms, contact,
      facilities: c.facilities.map((f) => f.join(' | ')).join('\n'),
      images: c.images || defaults.images,
      heroImages: c.heroImages || c.images?.hero || defaults.heroImages,
      offer: c.offer || {},
    });
  }
  async function loadDashboardPage(authToken = token) {
    const params = new URLSearchParams({
      page: String(dashboardPage),
      limit: '5',
      upcoming: 'true',
    });
    const result = await call('/admin/orders?' + params.toString(), 'GET', undefined, authToken);
    const rows = Array.isArray(result) ? result : (result.orders || []);
    setDashboardRows(rows);
    setDashboardTotal(Array.isArray(result) ? rows.length : Number(result.totalCount || 0));
  }
  async function loadBookings(authToken = token) {
    setBookingLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(bookingPage),
        limit: '5',
        search,
      });
      const result = await call('/admin/orders?' + params.toString(), 'GET', undefined, authToken);
      const rows = Array.isArray(result) ? result : (result.orders || []);
      setBookingRows(rows);
      setBookingTotal(Array.isArray(result) ? rows.length : Number(result.totalCount || 0));
    } catch (e) {
      if (e.status === 401) {
        await Swal.fire({ icon: 'error', title: 'Session expired', text: 'Please log in again.' });
        logout();
      } else {
        await Swal.fire({ icon: 'error', title: 'Could not load bookings', text: e.message });
      }
    } finally {
      setBookingLoading(false);
    }
  }
  async function deleteHeroImage(src, index) {
    const match = src.match(/\/uploads\/([^/?]+)/);
    if (match) {
      const res = await fetch(apiUrl('/admin/upload/' + encodeURIComponent(match[1])), {
        method: 'DELETE',
        headers: { 'Authorization': 'Bearer ' + token },
      });
      if (!res.ok) {
        const json = await res.json();
        const err = new Error(json.error);
        err.status = res.status;
        throw err;
      }
    }
    setData((current) => ({
      ...current,
      heroImages: current.heroImages.filter((_, i) => i !== index),
    }));
  }
  const run = async (action, done = '') => {
    try {
      await action();
      await load();
      setConfirm('');
      if (done) await Swal.fire({ icon: 'success', title: done, timer: 1800, showConfirmButton: false });
      return true;
    }
    catch (e) {
      if (e.status === 401) {
        await Swal.fire({ icon: 'error', title: 'Session expired', text: 'Please log in again.' });
        logout();
      } else {
        await Swal.fire({ icon: 'error', title: 'Error', text: e.message });
      }
      return false;
    }
  };
  const logout = () => {
    sessionStorage.removeItem(TOKEN_KEY);
    setToken('');
    setData(null);
    setUsername('');
    setPassword('');
  };
  async function login(e) {
    e.preventDefault();
    try {
      const res = await fetch(apiUrl('/admin/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      sessionStorage.setItem(TOKEN_KEY, json.token);
      await load(json.token);
      setToken(json.token);
      setUsername('');
      setPassword('');
      setMessage('');
      await Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Logged in', timer: 1500, showConfirmButton: false });
    } catch (err) {
      await Swal.fire({ icon: 'error', title: 'Login failed', text: err.message });
    }
  }
  useEffect(() => {
    setToken(sessionStorage.getItem(TOKEN_KEY) || '');
    setSessionChecked(true);
  }, []);
  useEffect(() => {
    if (!token) return;
    load(token).catch(async (e) => {
      if (e.status === 401) {
        await Swal.fire({ icon: 'error', title: 'Session expired', text: 'Please log in again.' });
        logout();
      } else await Swal.fire({ icon: 'error', title: 'Error', text: e.message });
    });
  }, [token]);
  useEffect(() => {
    if (tab !== 'Dashboard' || !token) return;
    loadDashboardPage(token);
  }, [tab, dashboardPage, token]);
  useEffect(() => {
    if (tab !== 'Bookings' || !token) return;
    loadBookings(token);
  }, [tab, bookingPage, search, token]);
  useEffect(() => {
    if (tab !== 'Rooms' || !availabilityFrom || !availabilityTo || availabilityTo <= availabilityFrom) {
      setAvailabilityRows([]);
      return;
    }
    let cancelled = false;
    setAvailabilityLoading(true);
    Promise.all([1, 2, 3].map((roomType) => fetch(apiUrl('/availability?' + new URLSearchParams({
      roomType: String(roomType), checkIn: availabilityFrom, checkOut: availabilityTo,
    }))).then((res) => res.ok ? res.json() : Promise.reject(new Error('Availability failed')))))
      .then((rows) => { if (!cancelled) setAvailabilityRows(rows); })
      .catch(() => { if (!cancelled) setAvailabilityRows([]); })
      .finally(() => { if (!cancelled) setAvailabilityLoading(false); });
    return () => { cancelled = true; };
  }, [tab, availabilityFrom, availabilityTo]);

  if (!sessionChecked) return <Loader label="Checking admin session..." />;
  if (!token) return (
    <form className="panel login" onSubmit={login}>
      <img src="/logo.jpeg" alt="Lé Heaven Inn" />
      <h2>Admin login</h2>
      <label>Username<input required value={username} onChange={(e) => setUsername(e.target.value)} /></label>
      <label>Password
        <div className="password-field">
          <input type={showPassword ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} />
          <button type="button" aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(!showPassword)}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z" />
              <circle cx="12" cy="12" r="3" />
              {!showPassword && <path d="M3 3l18 18" />}
            </svg>
          </button>
        </div>
      </label>
      <button>Log in</button>
      <p role="alert">{message}</p>
    </form>
  );
  if (!data) return <Loader label="Loading admin..." />;

  const remove = (path) => <button type="button" onClick={async () => {
    const result = await Swal.fire({
      icon: 'warning', title: 'Delete this item?', text: 'This action cannot be undone.',
      showCancelButton: true, confirmButtonText: 'Yes, delete', cancelButtonText: 'Keep',
    });
    if (result.isConfirmed) run(() => call(path, 'DELETE'), 'Deleted');
  }}>Delete</button>;

  const today = new Date().toLocaleDateString('en-CA');
  const dashboardPageCount = Math.max(1, Math.ceil(dashboardTotal / 5));
  const dashboardStart = dashboardTotal ? (dashboardPage - 1) * 5 + 1 : 0;
  const dashboardEnd = Math.min(dashboardPage * 5, dashboardTotal);
  const list = tab === 'Dashboard' ? dashboardRows : bookingRows;
  const bookingPageCount = Math.ceil(bookingTotal / 5);
  const bookingStart = bookingTotal ? (bookingPage - 1) * 5 + 1 : 0;
  const bookingEnd = Math.min(bookingPage * 5, bookingTotal);

  async function saveSettings(e, room) {
    e.preventDefault();
    const form = new FormData(e.target);
    const cost = Number(form.get('COST'));
    const count = Number(form.get('ROOM_COUNT'));
    const maxAdults = Number(form.get('MAX_ADULTS'));
    const extraAllowed = form.get('EXTRA_ADULT_ALLOWED') === 'true';
    const extraCharge = extraAllowed ? Number(form.get('EXTRA_ADULT_CHARGE')) : 0;
    const maxExtra = extraAllowed
      ? Number(form.get('MAX_EXTRA_ADULTS'))
      : Number(room?.MAX_EXTRA_ADULTS ?? 1);
    const name = String(form.get('NAME') || '').trim();
    if (!name || ![cost, count, maxAdults, maxExtra].every((value) => Number.isFinite(value) && value > 0) ||
      !Number.isInteger(count) || !Number.isInteger(maxAdults) || !Number.isInteger(maxExtra) ||
      extraCharge < 0 || (extraAllowed && extraCharge <= 0)) {
      Swal.fire({ icon: 'error', title: 'Invalid settings', text: 'Use positive whole numbers. Extra adult charge must be positive when enabled.' });
      return;
    }
    return run(() => call(room ? `/admin/rooms/${room._id}` : '/admin/rooms', room ? 'PUT' : 'POST', {
      NAME: name, COST: cost, ROOM_COUNT: count, MAX_ADULTS: maxAdults,
      EXTRA_ADULT_ALLOWED: extraAllowed, EXTRA_ADULT_CHARGE: extraCharge,
      MAX_EXTRA_ADULTS: maxExtra,
    }).then(() => {
      if (!room) setAddRoomOpen(false);
    }), room ? 'Room settings saved' : 'Room added');
  }
  async function deleteRoom(room) {
    const result = await Swal.fire({
      icon: 'warning', title: `Delete ${room.NAME || 'this room'}?`,
      text: 'This action cannot be undone.', showCancelButton: true,
      confirmButtonText: 'Yes, delete', cancelButtonText: 'Keep',
    });
    if (result.isConfirmed) run(() => call('/admin/rooms/' + room._id, 'DELETE'), 'Room deleted');
  }
  async function deleteBooking(id) {
    const result = await Swal.fire({
      icon: 'warning', title: 'Delete this booking?',
      text: 'This action cannot be undone.', showCancelButton: true,
      confirmButtonText: 'Yes, delete', cancelButtonText: 'Keep',
    });
    if (!result.isConfirmed) return;
    const deleted = await run(() => call('/admin/orders/' + id, 'DELETE'), 'Deleted');
    if (deleted && bookingRows.length === 1 && bookingPage > 1) setBookingPage(bookingPage - 1);
    else if (deleted) loadBookings();
  }
  async function deleteDashboardBooking(id) {
    const result = await Swal.fire({
      icon: 'warning', title: 'Delete this booking?',
      text: 'This action cannot be undone.', showCancelButton: true,
      confirmButtonText: 'Yes, delete', cancelButtonText: 'Keep',
    });
    if (!result.isConfirmed) return;
    const deleted = await run(() => call('/admin/orders/' + id, 'DELETE'), 'Deleted');
    if (deleted && dashboardRows.length === 1 && dashboardPage > 1) setDashboardPage(dashboardPage - 1);
    else if (deleted) {
      loadDashboardPage(token);
      load(token);
    }
  }
  const saveContent = (e) => {
    e.preventDefault();
    const facilities = data.facilities.split('\n').filter((l) => l.trim())
      .map((l) => { const [name, ...rest] = l.split('|'); return [name.trim(), rest.join('|').trim()]; });
    run(async () => {
      await call('/admin/content', 'PUT', {
        facilities, contact: data.contact, images: data.images, heroImages: data.heroImages, offer: data.offer,
      });
      localStorage.setItem('websiteContentRevision', String(Date.now()));
      dispatchEvent(new Event('websiteContentRevision'));
    }, 'Website updated');
  };
  async function setOfferEnabled(enabled) {
    const previous = data.offer.enabled;
    setData({ ...data, offer: { ...data.offer, enabled } });
    try {
      await call('/admin/offer-enabled', 'PUT', { enabled });
      localStorage.setItem('websiteContentRevision', String(Date.now()));
      dispatchEvent(new Event('websiteContentRevision'));
      await Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'success',
        title: enabled ? 'Special offer enabled' : 'Special offer disabled',
        timer: 1500,
        showConfirmButton: false,
      });
    } catch (e) {
      setData((current) => ({ ...current, offer: { ...current.offer, enabled: previous } }));
      await Swal.fire({ icon: 'error', title: 'Could not update offer', text: e.message });
    }
  }

  return (
    <>
      <button type="button" className="admin-menu-toggle" aria-label={menuOpen ? 'Close admin menu' : 'Open admin menu'} aria-controls="admin-menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
        <span /><span /><span />
      </button>
      <div className="shell">
      {menuOpen && <button type="button" className="admin-menu-overlay" aria-label="Close admin menu" onClick={() => setMenuOpen(false)} />}
      <aside id="admin-menu" className={`side ${menuOpen ? 'open' : ''}`}>
        <div className="admin-menu-header">
          <img src="/logo.jpeg" alt="Lé Heaven Inn" />
          <div><span>Administration</span><strong>Lé Heaven Inn</strong></div>
        </div>
        <p className="admin-menu-label">Menu</p>
        {tabs.map((t, index) => <button key={t} className={t === tab ? 'on' : ''} onClick={() => {
          setTab(t);
          setMenuOpen(false);
          history.replaceState({ ...history.state, adminTab: t }, '', location.href);
          setMessage('');
        }}><span className="admin-tab-index">{String(index + 1).padStart(2, '0')}</span><span>{t}</span></button>)}
        <div className="admin-menu-actions">
        <a href="/#home" onClick={() => setMenuOpen(false)}><span aria-hidden="true">↗</span>View website</a>
        <button onClick={async () => {
          const result = await Swal.fire({
            icon: 'question', title: 'Log out?', showCancelButton: true,
            confirmButtonText: 'Log out', cancelButtonText: 'Stay',
          });
          if (result.isConfirmed) {
            setMenuOpen(false);
            logout();
          }
        }}><span aria-hidden="true">↪</span>Log out</button>
        </div>
      </aside>
      <main className="admin">
        <h2>{tab}</h2>
        <p role="status">{message}</p>
        {tab === 'Dashboard' && (
          <div className="stats">
            {[['All bookings', dashboardStats.allBookings], ['Upcoming', dashboardStats.upcoming],
              ['Check-in today', dashboardStats.checkInToday],
              ['Booked value', money(dashboardStats.bookedValue)]]
              .map(([l, v]) => <div key={l} className="panel">{l}<h2>{v}</h2></div>)}
          </div>
        )}
        {tab === 'Bookings' && <input aria-label="Search bookings" placeholder="Search name or mobile" value={search} onChange={(e) => {
          setSearch(e.target.value);
          setBookingPage(1);
        }} />}
        {(tab === 'Dashboard' || tab === 'Bookings') && (
          <div className="scroll panel">
            <table>
              <thead><tr>{['Guest', 'Mobile', 'Room', 'Check-in', 'Check-out', 'Total', ''].map((h) => <th key={h}>{h}</th>)}</tr></thead>
              <tbody>{list.map((o) => (
                <tr key={o._id}>
                  <td>{o.CUS_NAME}</td><td>{o.CUS_MOB}</td>
                  <td>{data.rooms.find((r) => Number(r._id) === Number(o.CUS_ROOMTYPE))?.NAME || ['Whole Villa', 'Deluxe', 'Classic'][Number(o.CUS_ROOMTYPE) - 1] || o.CUS_ROOMTYPE}
                    {' · '}{o.CUS_NOOFROOMS || 0} room{Number(o.CUS_NOOFROOMS) === 1 ? '' : 's'}</td>
                  <td>{o.CUS_FROMDATE}</td><td>{o.CUS_TODATE}</td><td>{money(o.CUS_TOTALAMT)}</td>
                  <td>{tab === 'Bookings'
                    ? <button type="button" className="booking-delete-button" onClick={() => deleteBooking(o._id)}>Delete</button>
                    : <button type="button" className="booking-delete-button" onClick={() => deleteDashboardBooking(o._id)}>Delete</button>}</td>
                </tr>
              ))}</tbody>
            </table>
            {!list.length && <p>No bookings found.</p>}
          </div>
        )}
        {tab === 'Dashboard' && (
          <div className="booking-pagination">
            <p>Showing {dashboardStart}–{dashboardEnd} of {dashboardTotal}</p>
            <div>
              <button type="button" disabled={dashboardPage <= 1} onClick={() => setDashboardPage(dashboardPage - 1)}>Previous</button>
              {Array.from({ length: dashboardPageCount }, (_, index) => index + 1).map((page) =>
                <button type="button" key={page} className={page === dashboardPage ? 'on' : ''} onClick={() => setDashboardPage(page)}>{page}</button>)}
              <button type="button" disabled={dashboardPage >= dashboardPageCount} onClick={() => setDashboardPage(dashboardPage + 1)}>Next</button>
            </div>
          </div>
        )}
        {tab === 'Bookings' && (
          <div className="booking-pagination">
            <p>Showing {bookingStart}–{bookingEnd} of {bookingTotal}</p>
            <div>
              <button type="button" disabled={bookingPage <= 1 || bookingLoading} onClick={() => setBookingPage(bookingPage - 1)}>Previous</button>
              {Array.from({ length: bookingPageCount }, (_, index) => index + 1).map((page) =>
                <button type="button" key={page} className={page === bookingPage ? 'on' : ''} disabled={bookingLoading} onClick={() => setBookingPage(page)}>{page}</button>)}
              <button type="button" disabled={bookingPage >= bookingPageCount || bookingLoading} onClick={() => setBookingPage(bookingPage + 1)}>Next</button>
            </div>
          </div>
        )}
        {tab === 'Rooms' && (
          <div className="panel">
            <h3>Room availability</h3>
            <div className="grid availability-grid">
              <label>Check-in<input type="date" value={availabilityFrom} onChange={(e) => setAvailabilityFrom(e.target.value)} /></label>
              <label>Check-out<input type="date" min={availabilityFrom} value={availabilityTo} onChange={(e) => setAvailabilityTo(e.target.value)} /></label>
            </div>
            {availabilityLoading && <p>Checking availability…</p>}
            {!availabilityLoading && availabilityTo <= availabilityFrom && <p>Check-out must be after check-in.</p>}
            {!availabilityLoading && availabilityTo > availabilityFrom && (
              <div className="scroll">
                <table>
                  <thead><tr>{['Room type', 'Total', 'Booked', 'Available'].map((h) => <th key={h}>{h}</th>)}</tr></thead>
                  <tbody>{availabilityRows.map((row) => {
                    const room = data.rooms.find((r) => Number(r._id) === row.roomType);
                    return <tr key={row.roomType}><td>{room?.NAME || ['Whole Villa', 'Deluxe', 'Classic'][row.roomType - 1]}</td><td>{row.total}</td><td>{row.booked}</td><td>{row.available}</td></tr>;
                  })}</tbody>
                </table>
              </div>
            )}
            {tab === 'Rooms' && (
              <div className="room-page-actions">
                <button type="button" onClick={() => setAddRoomOpen(!addRoomOpen)}>{addRoomOpen ? 'Close' : 'Add room'}</button>
              </div>
            )}
            {tab === 'Rooms' && addRoomOpen && <RoomSettingsCard isNew onSave={saveSettings} onDelete={deleteRoom} />}
            {tab === 'Rooms' && data.rooms.map((room) =>
              <RoomSettingsCard key={room._id} room={room} onSave={saveSettings} onDelete={deleteRoom} />)}
          </div>
        )}
        {tab === 'Website content' && (
          <form className="panel grid" onSubmit={saveContent}>
            <label>Facilities (one per line: name | description)
              <textarea rows="8" value={data.facilities} onChange={(e) => setData({ ...data, facilities: e.target.value })} />
            </label>
            {Object.keys(defaults.contact).filter((k) => k !== 'mapEmbed' && k !== 'mapLink').map((k) => (
              <label key={k}>{k}<input value={data.contact[k] || ''} onChange={(e) => setData({ ...data, contact: { ...data.contact, [k]: e.target.value } })} /></label>
            ))}
            <label>Map embed URL<textarea rows="3" value={data.contact.mapEmbed || ''} onChange={(e) => setData({ ...data, contact: { ...data.contact, mapEmbed: e.target.value } })} /></label>
            <label>Map link<input value={data.contact.mapLink || ''} onChange={(e) => setData({ ...data, contact: { ...data.contact, mapLink: e.target.value } })} /></label>
            <button>Save website</button>
          </form>
        )}
        {tab === 'Images' && (
          <div className="panel grid image-upload-card">
            <div className="image-upload-heading">
              <p>Image management</p>
              <h3>Upload a new image</h3>
              <span>Choose where the image belongs, then select a JPG, PNG or WebP file up to 5 MB.</span>
            </div>
            <label>Upload target
              <select value={uploadTarget} onChange={(e) => setUploadTarget(e.target.value)}>
                <option value="gallery">Gallery (add image)</option>
                <option value="hero">Hero image (add)</option>
                <option value="room1">Whole Villa room image</option>
                <option value="room2">Deluxe room image</option>
                <option value="room3">Classic room image</option>
                <option value="home">Make yourself at home image</option>
                <option value="offerImage">Special offer image</option>
              </select>
            </label>
            <label className="file-drop">Image file
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setUploadFile(e.target.files?.[0] || null)} />
              <span>{uploadFile ? uploadFile.name : 'Choose JPG, PNG or WebP'}</span>
            </label>
            <button type="button" onClick={() => uploadImage().then(async () => {
              await Swal.fire({ icon: 'success', title: 'Image uploaded', timer: 1800, showConfirmButton: false });
            }).catch(async (e) => {
              if (e.status === 401) {
                await Swal.fire({ icon: 'error', title: 'Session expired', text: 'Please log in again.' });
                logout();
              } else await Swal.fire({ icon: 'error', title: 'Upload failed', text: e.message });
            })}>Upload image</button>
            {uploadTarget === 'offerImage' && <h3>Special offer</h3>}
            {uploadTarget === 'offerImage' && <>
            <label className="offer-toggle">
              <input type="checkbox" checked={data.offer.enabled} onChange={(e) => setOfferEnabled(e.target.checked)} />
              <span className="offer-toggle-track" aria-hidden="true"><span /></span>
              <span>Enabled</span>
              <span className="offer-status">{data.offer.enabled ? 'Special offer enabled' : 'Special offer disabled'}</span>
            </label>
            <label>Title<input value={data.offer.title || ''} onChange={(e) => setData({ ...data, offer: { ...data.offer, title: e.target.value } })} /></label>
            <label>Description<textarea value={data.offer.description || ''} onChange={(e) => setData({ ...data, offer: { ...data.offer, description: e.target.value } })} /></label>
            <label>Start date<input type="date" value={data.offer.startDate || ''} onChange={(e) => setData({ ...data, offer: { ...data.offer, startDate: e.target.value } })} /></label>
            <label>End date<input type="date" value={data.offer.endDate || ''} onChange={(e) => setData({ ...data, offer: { ...data.offer, endDate: e.target.value } })} /></label>
            <label>Button text<input value={data.offer.buttonText || ''} onChange={(e) => setData({ ...data, offer: { ...data.offer, buttonText: e.target.value } })} /></label>
            </>}
            {uploadTarget === 'hero' && <div className="hero-manager">
              {(data.heroImages || []).map((src, index) => (
                <div key={src + index} className="hero-manager-item">
                  <img src={src} alt={`Hero ${index + 1}`} />
                  <button type="button" onClick={() => deleteHeroImage(src, index).catch(async (e) => {
                    if (e.status === 401) {
                      await Swal.fire({ icon: 'error', title: 'Session expired', text: 'Please log in again.' });
                      logout();
                    } else await Swal.fire({ icon: 'error', title: 'Delete failed', text: e.message });
                  })}>Delete</button>
                  <button type="button" disabled={index === 0} onClick={() => {
                    const next = [...data.heroImages];
                    [next[index - 1], next[index]] = [next[index], next[index - 1]];
                    setData({ ...data, heroImages: next });
                  }}>Up</button>
                  <button type="button" disabled={index === data.heroImages.length - 1} onClick={() => {
                    const next = [...data.heroImages];
                    [next[index], next[index + 1]] = [next[index + 1], next[index]];
                    setData({ ...data, heroImages: next });
                  }}>Down</button>
                </div>
              ))}
            </div>}
            <button type="button" onClick={saveContent}>Save website</button>
          </div>
        )}
      </main>
      </div>
    </>
  );
}
