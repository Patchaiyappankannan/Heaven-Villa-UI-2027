# Heaven Villa Client

React + Vite website for Heaven Villa.

## Setup

```powershell
cd Client
npm install
npm run dev
```

Create `Client/.env`:

```env
VITE_API_URL=http://localhost:3005
```

For production API:

```env
VITE_API_URL=https://your-api-domain.com
```

## Commands

```powershell
npm run dev      # Start Vite development server
npm run build    # Create production build in dist/
npm run preview  # Preview production build
```

## Project files

- `src/App.jsx` — main website layout
- `src/Hero.jsx` — auto slider hero
- `src/Rooms.jsx` — rooms, booking and Google Map
- `src/Gallery.jsx` — 3D gallery carousel
- `src/Booking.jsx` — booking form
- `src/api.js` — API requests
- `src/content.js` — default contact/facility content
- `public/photos/` — website/gallery images

## Git ignore

`node_modules`, `dist`, `.env`, logs, editor files and temporary files are ignored by `Client/.gitignore`.
