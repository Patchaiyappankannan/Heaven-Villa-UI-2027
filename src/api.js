import { apiUrl } from './apiUrl';

async function request(path, body) {
  const res = await fetch(apiUrl(path), body && {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(text);
  return JSON.parse(text);
}

// roomslist table columns theriyadhu: unga column names vera-na inga mathunga
const pick = (row, keys) => row[keys.find((k) => row[k] != null)];

export async function getRooms() {
  const rows = await request('/roomlist');
  return rows.map((r) => ({
    id: pick(r, ['ROOM_TYPE', 'ROOMTYPE', 'ROOM_ID', 'id', 'ID']),
    name: pick(r, ['ROOM_NAME', 'ROOMNAME', 'name', 'NAME']) ?? 'Room',
    price: Number(pick(r, ['ROOM_PRICE', 'PRICE', 'AMOUNT', 'price', 'COST']) ?? 0),
    about: pick(r, ['ROOM_DESC', 'DESCRIPTION', 'description']) ?? '',
    image: pick(r, ['ROOM_IMAGE', 'IMAGE', 'image']),
    capacity: Number(pick(r, ['ROOM_COUNT', 'ROOMCOUNT', 'room_count']) ?? 0),
  }));
}
export const checkAvailability = (body) => request('/check-availability', body);
export async function getAvailability(roomType, checkIn, checkOut) {
  const params = new URLSearchParams({ roomType: String(roomType), checkIn, checkOut });
  const res = await fetch(apiUrl('/availability?' + params.toString()));
  const text = await res.text();
  if (!res.ok) throw new Error(text);
  return JSON.parse(text);
}
export const createOrder = (body) => request('/orders', body);
