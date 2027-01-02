# Lé Heaven Inn UI

React + Vite frontend for the Lé Heaven Inn villa website and booking/admin experience.

The UI is a single-page application with:

- A responsive public villa website.
- Room listing and live availability checks.
- Booking creation with guest/date/room validation.
- A protected admin dashboard for bookings, rooms, website content, offers, and images.
- Dynamic website content loaded from the API.
- A date-controlled special-offer modal.
- Vercel SPA routing for `/admin` and hash-based navigation.

## Technology

- React 18
- React DOM 18
- Vite 6
- SweetAlert2
- Native Fetch API
- Native browser APIs (`IntersectionObserver`, `localStorage`, `sessionStorage`, hash navigation)
- CSS in `src/index.css`

No frontend router package is used. Public navigation uses URL hashes, while the admin view is selected by `#admin` or a `/admin` pathname.

## Repository layout

```text
Heaven-Villa-UI-2027/
├── index.html               # HTML entry, metadata, favicon, Google Fonts
├── package.json             # Dependencies and Vite scripts
├── vercel.json              # SPA rewrites for Vercel
├── vite.config.js           # React plugin configuration
├── public/
│   ├── logo*.jpeg/png       # Brand assets
│   ├── upi-scanner.png      # Booking UPI scanner
│   └── photos/              # Default hero/gallery/villa/room images
└── src/
    ├── main.jsx             # React entry and OfferProvider
    ├── App.jsx              # Public layout, navigation, content sync, footer
    ├── Hero.jsx             # Auto-rotating hero slider
    ├── Rooms.jsx            # Room cards, map, property details
    ├── Booking.jsx          # Booking form and availability UI
    ├── Gallery.jsx          # 3D gallery carousel
    ├── Photo.jsx            # Image wrapper
    ├── Admin.jsx            # Login and complete admin dashboard
    ├── OfferContext.jsx     # Special offer loading/date visibility
    ├── api.js               # Public API functions
    ├── apiUrl.js            # VITE_API_URL URL builder
    ├── content.js           # Default facilities/contact/images
    └── index.css            # Public and admin styles
```

## Requirements

- Node.js 18 or newer recommended.
- npm.
- The Heaven Villa API running locally or deployed.
- A SQL database configured by the API.
- A valid API admin account for dashboard access.

The frontend does not connect directly to SQL. It communicates with the API through HTTP.

## Install

Run commands from this UI directory:

```powershell
cd C:\Users\ADMIN\Documents\GitHub\Heavenvilla\Heaven-Villa-UI-2027
npm install
```

If `package-lock.json` is present, use `npm ci` for a reproducible install:

```powershell
npm ci
```

## Environment variables

Create `.env` in the UI directory:

```env
VITE_API_URL=http://localhost:3005
VITE_UPI_ID=your-upi-id@bank
```

### `VITE_API_URL`

Base URL of the Heaven Villa API.

- Local example: `http://localhost:3005`
- Production example: `https://api.example.com`
- If omitted, API URLs are relative to the frontend origin.

`src/apiUrl.js` removes trailing slashes from the value and creates URLs such as:

```text
http://localhost:3005/roomlist
http://localhost:3005/content
http://localhost:3005/admin/orders
```

For a separate production frontend and API, set the API domain and ensure the API enables CORS for the frontend origin.

### `VITE_UPI_ID`

UPI ID displayed in the booking form. It is not used to process a payment; the UI currently describes booking as “Pay at the hotel.”

The UPI scanner image is loaded from:

```text
/upi-scanner.png
```

Replace the file in `public/` to change the scanner.

## Run locally

Start the API first, then start the UI:

```powershell
npm run dev
```

Vite prints the local URL, normally:

```text
http://localhost:5173
```

The public site is available at `/`. The admin dashboard is available at:

```text
http://localhost:5173/#admin
```

or:

```text
http://localhost:5173/admin
```

`/admin` is handled by Vite’s SPA fallback during development.

## npm scripts

```powershell
npm run dev      # Start Vite development server
npm run build    # Build production files into dist/
npm run preview  # Preview the dist/ build locally
```

There is currently no lint or test script.

## Public website behavior

### Navigation

The top navigation links to:

- `#home`
- `#facilities`
- `#rooms`
- `#gallery`
- `#contact`

The active menu item follows the section currently in the viewport. The mobile menu closes after a navigation link is selected.

### Hero

`Hero.jsx` displays `content.heroImages` when available, otherwise `content.js` defaults. It:

- Rotates every five seconds.
- Supports previous/next controls.
- Supports dot navigation.
- Stops rotating when only one image exists.
- Resets the active index when the image list changes.

Hero images can be added, deleted, reordered, and saved through the admin Images tab.

### Facilities

Facilities are loaded from API `GET /content`. If API content is unavailable, the UI uses defaults from `content.js`.

Each facility is stored as a two-item array:

```text
[facility name, description]
```

In the admin Website content tab, facilities are edited one per line:

```text
Swimming pool | Pool access for Deluxe rooms.
Extra beds | Extra beds are provided.
```

### Rooms

`Rooms.jsx` calls `GET /roomlist` through `src/api.js`.

The frontend accepts several common database column names:

- ID: `ROOM_TYPE`, `ROOMTYPE`, `ROOM_ID`, `id`, `ID`
- Name: `ROOM_NAME`, `ROOMNAME`, `name`, `NAME`
- Price: `ROOM_PRICE`, `PRICE`, `AMOUNT`, `price`, `COST`
- Description: `ROOM_DESC`, `DESCRIPTION`, `description`
- Image: `ROOM_IMAGE`, `IMAGE`, `image`

If a room is missing a name or price, the UI uses `Room` and `0`. A missing description uses a default private-stay description.

The room image is selected from dynamic `content.images.rooms` by room ID, then from a name-based fallback, then from the villa image.

### Booking flow

Each room card has its own `− / quantity / +` controls and a numeric quantity field. Adding a room with `+` adds it to the booking mix. A selected room also shows **Remove** at every positive quantity; using it resets that room to 0 and removes it from the booking total. The `−` control is disabled at 1. On narrow screens, the room controls wrap below the price.

The form:

- Supports multiple room types in one booking.
- Keeps a separate quantity for each selected room type.
- Calculates total room quantity as the sum of all selected quantities.
- Calculates total capacity as the sum of `(quantity × max adults per room)`.
- Uses 4 adults per room for Deluxe and any other room type.
- Uses 3 adults per room for Classic.
- Sets the first selected room quantity to `ceil(adults / max adults per room)`, minimum 1.
- When Adults increases beyond total capacity, increases the most recently selected room type.
- Never automatically reduces quantities when Adults decreases.
- Blocks submission when manually reduced quantities cannot fit all adults/children.
- Requires name, email, mobile, check-in, and check-out.
- Requires a 10-digit mobile number.
- Prevents check-in before today.
- Requires checkout after check-in.
- Calculates nights and total price from every selected room quantity.
- Checks availability for every selected room type after dates are selected.
- Checks availability again for every selected room type at submission.
- Creates the booking through `POST /orders`.
- Displays a success or failure message.

Room behavior:

- Room settings come from `roomslist`: price, total rooms, max adults, extra-adult toggle, charge, and max extra adults.
- Whole Villa defaults to 4 standard adults.
- Deluxe defaults to 4 standard adults.
- Classic defaults to 3 standard adults.
- Extra adults are OFF by default.
- Customer required rooms and extra adults update from the current room settings.
- The backend recalculates required rooms, extra adults, nights, and total.
- Whole Villa `ROOM_COUNT` is the number of chargeable Villa units.

The UI reads each room type's configured `ROOM_COUNT` from `GET /roomlist`, then uses `GET /availability` for the selected dates to cap the customer quantity. Availability subtracts overlapping bookings, excluding cancelled bookings. If a typed quantity exceeds the available count, it is reset to the maximum and the UI displays `Only X rooms available`. The UI recalculates availability when dates change, and the API revalidates the request against the database before saving.

The API remains the final authority for availability and booking validation.

### Availability

`GET /availability?roomType=<id>&checkIn=<yyyy-mm-dd>&checkOut=<yyyy-mm-dd>` returns:

```json
{
  "roomType": 2,
  "total": 3,
  "booked": 1,
  "available": 2
}
```

The UI also uses `POST /check-availability` before creating a booking.

### Booking API payload

`POST /orders` receives a JSON body containing common booking fields and an `items` array:

```text
CUS_NAME
CUS_EMAIL
CUS_MOB
CUS_FROMDATE        # dd/mm/yyyy in the current UI payload
CUS_TODATE          # dd/mm/yyyy in the current UI payload
CUS_NOOFADULT
CUS_NOOFCHILDREN
CUS_TOTALAMT
CREATED_DATE
CUS_PAYMENTID
CUS_NOOFDAYS
items[
  {
    CUS_ROOMTYPE,
    CUS_NOOFROOMS
  }
]
```

Example mixed booking:

```json
{
  "CUS_NAME": "Guest",
  "CUS_EMAIL": "guest@example.com",
  "CUS_MOB": "9876543210",
  "CUS_FROMDATE": "02/01/2027",
  "CUS_TODATE": "04/01/2027",
  "CUS_NOOFADULT": 6,
  "CUS_NOOFCHILDREN": 0,
  "CUS_TOTALAMT": 14000,
  "CREATED_DATE": "01/01/2027",
  "CUS_PAYMENTID": "PAY_AT_HOTEL",
  "CUS_NOOFDAYS": 2,
  "items": [
    { "CUS_ROOMTYPE": 2, "CUS_NOOFROOMS": 1 },
    { "CUS_ROOMTYPE": 3, "CUS_NOOFROOMS": 1 }
  ]
}
```

The API accepts this mixed `items` payload and creates one database order row per room type/quantity item. The existing single-room payload with `CUS_ROOMTYPE` and `CUS_NOOFROOMS` remains supported for backward compatibility.

The UI sends `CUS_PAYMENTID` as `PAY_AT_HOTEL`.

If booking creation succeeds but email delivery fails, the API returns an error beginning with `Error sending email`. The UI treats this as a saved booking with a confirmation-email warning.

### Gallery

`Gallery.jsx` renders a 3D carousel:

- Auto advances every 4.5 seconds.
- Pauses on mouse hover or keyboard focus.
- Supports previous/next buttons.
- Supports dot navigation.
- Clicking a side card brings it to the front.
- Uses lazy-loaded images.

Dynamic gallery images come from `content.images.gallery`.

### Dynamic content

`App.jsx` loads `GET /content` on startup and after a `websiteContentRevision` storage event.

`OfferContext.jsx` independently loads `GET /content` for the offer modal.

The UI uses defaults from `content.js` when API content is:

- Unavailable.
- Invalid.
- Missing a field.

Dynamic content includes:

- Facilities.
- Contact details.
- Map embed/link.
- Home image.
- Room images.
- Gallery images.
- Hero images.
- Special offer.

### Special offer modal

The offer modal is shown only when:

- `offer.enabled === true`
- `offer.startDate` exists.
- `offer.endDate` exists.
- Today is within the inclusive date range.
- The user has not closed it during the current page session.

Dates are compared using the `Asia/Kolkata` timezone. Closing the modal sets an in-memory closed state, not a permanent browser preference.

The admin dashboard can enable/disable an offer immediately. Content changes dispatch `websiteContentRevision` in the current window and set a storage key for other tabs.

### Contact and map

The footer displays:

- Address.
- Phone numbers separated by commas.
- Email.
- Google Maps link.
- WhatsApp floating link.

Phone numbers are converted to `tel:+91...` links. The UI adds `+91` to display text when it is missing.

The rooms page embeds `contact.mapEmbed`. The API validates map embed URLs when content is saved.

## Admin dashboard

Open `#admin` or `/admin` to access the dashboard.

### Login

The login form calls:

```text
POST /admin/login
```

The API returns a JWT. The UI stores it in `sessionStorage` under `adminToken`.

The token is sent as:

```text
Authorization: Bearer <token>
```

The dashboard:

- Restores the token from `sessionStorage`.
- Loads orders, rooms, and content.
- Logs out on a 401 response.
- Clears the token on logout.

Session storage means the token does not persist after the browser tab/session closes.

### Dashboard tabs

#### Dashboard

- All bookings count from `/admin/dashboard-stats`.
- Upcoming count.
- Check-ins today.
- Total booked value.
- Upcoming booking table with backend pagination.
- 5 rows per page.
- Showing `1–5 of N`, Previous/page numbers/Next.
- Delete confirmation.
- Last-row deletion moves to previous page.

#### Bookings

- Search by guest name or mobile across all bookings.
- Search resets to page 1.
- Backend pagination with 5 rows per page.
- View guest, mobile, room type/name, room count, dates, and total.
- Delete confirmation.
- Last-row deletion moves to previous page.

#### Rooms

- Availability is shown at the top.
- One collapsible card per room type.
- Header shows name, price/night, total rooms, and max adults.
- Edit expands readable fields.
- Name, price/night, total rooms, max adults, extra-adult toggle.
- Extra charge/max extra adults appear only when extra adults are on.
- Add room opens the same form.
- Delete is a secondary red button with confirmation.
- One Save button per card.

#### Website content

- Edit facilities.
- Edit address, phone, email.
- Edit map embed URL.
- Edit map link.
- Save content to `PUT /admin/content`.

#### Images

- Upload JPG, PNG, or WebP up to 5 MB.
- Add gallery images.
- Add hero images.
- Replace whole-villa, Deluxe, Classic, or home image.
- Upload/update special-offer image.
- Delete hero images.
- Reorder hero images.
- Save website content.
- Enable/disable a special offer.
- Edit offer title, description, dates, and button text.

The offer image upload is published immediately through `PUT /admin/content`. Other image uploads are staged in UI state and require **Save website** to publish.

### Admin API endpoints used

```text
POST   /admin/login
GET    /admin/orders
GET    /admin/dashboard-stats
DELETE /admin/orders/:id
GET    /admin/rooms
POST   /admin/rooms
PUT    /admin/rooms/:id
DELETE /admin/rooms/:id
PUT    /admin/content
PUT    /admin/offer-enabled
POST   /admin/upload
DELETE /admin/upload/:filename
GET    /content
GET    /availability
```

The API is responsible for JWT validation, login attempt limits, SQL updates, content validation, image upload validation, and authorization.

## API contract summary

The UI expects the API to provide:

```text
GET  /roomlist
POST /check-availability
GET  /availability
POST /orders
GET  /content
```

Admin endpoints are listed above.

The API should serve uploaded files at:

```text
/uploads/<filename>
```

The UI converts a relative upload URL to an absolute API URL using `apiUrl()`.

## Production build

Build:

```powershell
npm run build
```

Output:

```text
dist/
```

Preview:

```powershell
npm run preview
```

The preview server is only for local verification. Deploy `dist/` to a static host or use Vercel.

## Vercel deployment

`vercel.json` contains SPA rewrites:

```json
{
  "rewrites": [
    { "source": "/admin", "destination": "/index.html" },
    { "source": "/admin/", "destination": "/index.html" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

The rewrites ensure direct `/admin` requests load the SPA.

For Vercel:

1. Set the project root to `Heaven-Villa-UI-2027`.
2. Set build command to `npm run build`.
3. Set output directory to `dist`.
4. Set environment variables:
   - `VITE_API_URL`
   - `VITE_UPI_ID`
5. Deploy.
6. Verify `/`, `/admin`, and `/#admin`.

Environment variables are compiled into the frontend during `npm run build`. Changing them requires a rebuild/redeploy.

## Static asset behavior

Files under `public/` are copied to the build root.

Examples:

```text
public/logo.jpeg       -> /logo.jpeg
public/upi-scanner.png -> /upi-scanner.png
public/photos/...      -> /photos/...
```

Do not import public assets with `src/assets/...` assumptions. The UI uses root-relative URLs such as `/photos/hero1.jpg`.

## Content defaults

`src/content.js` contains fallback:

- Facilities.
- Address.
- Phone.
- Email.
- Map embed/link.
- Gallery images.
- Home image.
- Room images.
- Hero images.

Defaults are used only as fallback content. The API content is the source of truth when available.

## Troubleshooting

### Rooms show “Rooms could not be loaded”

- Confirm the API is running.
- Confirm `VITE_API_URL` points to the API.
- Open `GET /roomlist` directly.
- Check browser Network/CORS errors.
- Confirm the API SQL database is reachable.

### API calls use the wrong domain

- Check `.env`.
- Restart `npm run dev` after changing environment variables.
- Rebuild/redeploy after changing production environment variables.
- Confirm `VITE_API_URL` does not have a trailing slash; the builder removes it, but a clean URL is best.

### Admin login fails

- Confirm API `ADMIN_USER` and `ADMIN_PASSWORD`.
- Confirm API `JWT_SECRET`.
- Confirm the API is reachable.
- Check login attempt limits.
- Clear `sessionStorage` and retry.

### Admin session expires

JWTs expire after eight hours in the current API. Log in again.

### Uploaded image does not appear

- Confirm upload target.
- Confirm file type is JPG, PNG, or WebP.
- Confirm file size is 5 MB or smaller.
- For non-offer-image uploads, click **Save website**.
- Confirm API `/uploads` static serving works.
- Check browser Network errors.

### Offer modal does not appear

- Confirm `offer.enabled` is true.
- Confirm start/end dates.
- Confirm today is within the inclusive range.
- Confirm the modal was not closed in the current page session.
- Confirm `GET /content` returns the offer.
- Confirm `Asia/Kolkata` date behavior.

### `/admin` returns a host error

- Confirm SPA rewrites are deployed.
- Confirm `vercel.json` is in the UI project root.
- Use `/#admin` as a fallback.

### Build succeeds but production API calls fail

- Confirm `VITE_API_URL` was set before the build.
- Confirm CORS allows the frontend origin.
- Confirm HTTPS mixed-content rules are not blocking HTTP API calls.
- Confirm the API domain and routes are correct.

## Security notes

- Do not put API admin passwords or JWT secrets in frontend `.env`.
- `VITE_*` variables are exposed to browser code and must never contain secrets.
- Admin JWTs are stored in `sessionStorage`.
- The API must enforce authorization for all `/admin/*` routes.
- The frontend validates UX behavior, but the API is the security and booking authority.
- Avoid committing `.env` files or credentials.

## Development notes

- Public and admin UI are in one React application.
- `App.jsx` detects admin mode through `location.hash === '#admin'` or `location.pathname.startsWith('/admin')`.
- Public content loading is skipped in admin mode.
- Admin active tab is stored in `history.state.adminTab`.
- `websiteContentRevision` is used to notify same-window and cross-tab content listeners.
- `OfferContext` and `App` both fetch `/content`; this supports independent offer visibility and website content updates.
- The API is the final authority for room prices, availability, booking limits, and database updates.

## Related API

The frontend is designed to work with the sibling project:

```text
Heaven-Villa-API-2027/
```

Run the API according to its own README/configuration. The UI requires its HTTP endpoints and SQL schema to be available.
