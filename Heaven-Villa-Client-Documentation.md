# Heaven Villa Client Documentation

**Client handover and user guide**

Prepared for: Heaven Villa / Lé Heaven Inn  
Document date: 01 January 2027  
System: Website, booking, availability, admin dashboard, API, SQL database

---

## 1. Document purpose

This document explains how the Heaven Villa system works for the client and staff.

It covers:

- The public website.
- Room and booking selection.
- Mixed room booking.
- Availability and pricing.
- Booking confirmation email.
- Admin login and dashboard.
- Website content, images, and offers.
- SQL database and API responsibilities.
- Deployment, support, security, and current limitations.

This is a client/user guide. It is not a software developer setup manual.

---

## 2. System overview

The Heaven Villa system has three main parts:

1. **Public website**
   - Displays the villa, rooms, facilities, gallery, contact details, map, and booking form.
   - Customers can select room quantities and make bookings.

2. **Admin dashboard**
   - Staff can log in at `/#admin` or `/admin`.
   - Staff can view/delete bookings, manage rooms, edit website content, upload images, and manage special offers.

3. **Backend API and SQL database**
   - The API controls availability, booking validation, prices, room capacity, admin authorization, uploads, content, and email.
   - SQL Server stores rooms, bookings, website content, and users.

The website does not directly connect to SQL Server. It sends requests to the API.

---

## 3. Public website

### 3.1 Main navigation

The public website has these sections:

- Home
- Facilities
- Rooms
- Gallery
- Contact

The top menu follows the current section while the customer scrolls.

### 3.2 Home/Hero

The hero section displays one or more large images.

- Images rotate automatically.
- Customers can use previous/next controls.
- Customers can use image dots.
- If only one image exists, it remains static.

Admin staff can add, delete, and reorder hero images.

### 3.3 Facilities

Facilities are displayed as facility name and description.

Examples:

- Swimming pool
- Extra beds
- Dental kit
- Wi-Fi
- Parking
- Kitchen
- Garden

Admin staff can edit facilities from the Website content tab.

### 3.4 Rooms

Each room card displays:

- Room name
- Description
- Price per night
- Room image
- Quantity controls

The quantity controls are:

```text
−   quantity   +
```

The quantity starts at 0 for each room type. Once selected, the card also shows
a **Remove** button at every positive quantity. On narrow screens, the controls
wrap below the room price so they remain usable on mobile.

### 3.5 Gallery

The gallery is a 3D-style image carousel.

- It advances automatically.
- It pauses when the customer hovers or focuses on it.
- Previous/next controls are available.
- Dot navigation is available.
- Customers can click a side image to bring it to the front.

Admin staff can add gallery images.

### 3.6 Contact and map

The footer and rooms section display:

- Address
- Phone numbers
- Email
- Google Maps link
- Embedded Google Map
- WhatsApp chat link

Phone numbers are converted into call links.

---

## 4. Room booking

### 4.1 Selecting rooms

On the Rooms section:

1. Find the required room card.
2. Press `+` to add one room.
3. Type a room count in the quantity field, from 1 through the available count.
4. Press `−` to reduce the quantity; it is disabled at 1.
5. Press **Remove** to deselect the room at any selected quantity. This resets
   its quantity to 0 and updates the booking total.
6. Add other room types if a mixed booking is required.

Each room type keeps its own quantity.
These controls apply to all room types, including quantities set automatically
when the guest count requires additional rooms. If a typed number is above the
available count, it is reset to the maximum and the card displays
`Only X rooms available`.

Example:

```text
Deluxe: 1
Classic: 2
Other room: 1
```

The booking form shows the selected room mix.

### 4.2 Rooms field

The Rooms field in the booking form is:

- Read-only.
- Automatically calculated.
- Equal to the total quantity of all selected room types.

Example:

```text
Deluxe 1 + Classic 2 = Rooms 3
```

Customers cannot manually edit the Rooms field.

### 4.3 Adult capacity

The current adult capacity rules are:

| Room type | Maximum adults per room |
|---|---:|
| Deluxe | 4 |
| Classic | 3 |
| Any other room type | 4 |

The current ₹1 test room is an “other room type,” so it uses 4 adults per room.

### 4.4 First room selection

When the first room type is selected, the quantity is automatically set to:

```text
ceil(adults / max adults per room)
```

Minimum quantity:

```text
1
```

Examples:

- 6 adults + Deluxe: `ceil(6 / 4) = 2` Deluxe rooms.
- 6 adults + Classic: `ceil(6 / 3) = 2` Classic rooms.
- 6 adults + other type: `ceil(6 / 4) = 2` rooms.

### 4.5 Adults increase

When Adults increases beyond the current total capacity:

- The quantity of the most recently selected room type increases.
- The system adds only enough rooms to fit everyone.
- Existing quantities for other room types are not overwritten.

Example:

```text
Deluxe 1 = capacity 4
Classic 1 = capacity 3
Total capacity = 7
Adults = 8
```

If Classic was most recently selected:

```text
Classic increases from 1 to 2
New total capacity = 10
```

### 4.6 Adults decrease

When Adults decreases:

- Quantities are not automatically reduced.
- The customer's chosen mix remains unchanged.
- The customer can manually reduce quantities using `−`, or deselect a room
  using **Remove**.

This prevents an automatic decrease from removing a room mix the customer chose.

### 4.7 Manual quantity reduction

If the customer manually reduces quantities below the required guest capacity:

- A message appears.
- Booking submission is blocked.
- The customer must add rooms or reduce Adults/Children.

The system does not silently accept a booking that cannot fit all guests.

### 4.8 Children

Children are included in the total guest count.

The current booking validation uses:

```text
Adults + Children
```

The selected room capacity must be high enough for all adults and children.

---

## 5. Mixed room booking

### 5.1 Mixed room selection

The customer can select more than one room type in one booking.

Example:

```text
Deluxe: 1
Classic: 1
```

The booking form sends each room type and quantity separately.

### 5.2 Total price

Total price is calculated from every selected room:

```text
sum(quantity × room price per night) × number of nights
```

Example:

```text
Deluxe 1 × ₹3500
Classic 1 × ₹2500
Nights 2

Total = (3500 + 2500) × 2 = ₹12000
```

The API recalculates price using database room prices. Customer-supplied prices are not trusted.

### 5.3 Submitted booking data

The mixed booking sends each room type and quantity in an `items` array:

```json
{
  "items": [
    { "CUS_ROOMTYPE": 2, "CUS_NOOFROOMS": 1 },
    { "CUS_ROOMTYPE": 3, "CUS_NOOFROOMS": 1 }
  ]
}
```

The API creates one database booking row per item.

### 5.4 Whole Villa and individual room booking

The current backend rejects mixing Whole Villa (room type 1) with individual room types such as Deluxe or Classic.

Current rule:

- Whole Villa can be booked alone.
- Individual room types can be mixed with each other.
- Whole Villa cannot currently be mixed with Deluxe/Classic in one booking.

---

## 6. Availability

### 6.1 Availability check

After check-in and check-out dates are selected:

- The system checks availability for every selected room type.
- It displays checking status.
- It blocks booking if any selected room type is sold out.
- It checks availability again when the customer submits.

### 6.2 Date rules

- Check-in cannot be before today.
- Check-out must be after check-in.
- Checkout date is not counted as a booked night.
- Availability is checked for each night from check-in to the day before check-out.

### 6.3 Room count

The website reads SQL `ROOM_COUNT` through the room-list API. For selected
dates, available rooms equal the configured count minus overlapping bookings;
cancelled bookings do not consume availability. Availability is recalculated
when the customer changes dates.

For Whole Villa, `ROOM_COUNT` is the number of chargeable Villa units, not the number of physical rooms.

The admin-assigned count is the source of truth; missing or invalid database
counts are not replaced with hardcoded website capacities. The API checks
availability again before saving a booking.

### 6.4 Whole Villa availability

For availability:

- Any individual room booking blocks the Whole Villa.
- A Whole Villa booking blocks all individual room availability.
- A Villa booking makes Villa availability 0.
- Classic/Deluxe booking makes Villa availability 0.
- A Whole Villa booking makes Classic/Deluxe availability 0.
- A Villa booking even for 1 chargeable unit blocks the whole property for those dates.

---

## 7. Booking submission

### 7.1 Required fields

The customer must enter:

- Name
- Valid email
- 10-digit mobile number
- Check-in date
- Check-out date
- Adults
- Children

The Email field rejects values such as `Kannan` because they are not valid email addresses.

### 7.2 Payment

The current booking flow uses:

```text
PAY_AT_HOTEL
```

The UPI section displays:

- UPI ID
- UPI scanner image

The current website does not process an online payment. It creates a booking for payment at the hotel.

### 7.3 Confirmation email

After booking creation:

- The API sends a confirmation email to the guest.
- The email includes check-in, check-out, and total.

If the booking is saved but email delivery fails:

- The API returns `Error sending email`.
- The website displays a warning that booking was saved but confirmation email could not be sent.

Staff should check the booking list if an email failure occurs.

---

## 8. Admin dashboard

Open:

```text
/#admin
```

or:

```text
/admin
```

### 8.1 Login

The admin login requires:

- Username
- Password

The API issues a JWT valid for 8 hours.

The frontend stores the JWT in browser session storage.

The session ends when:

- The browser tab/session closes.
- The JWT expires.
- Staff logs out.
- The API returns an invalid-session response.

### 8.2 Dashboard

Dashboard shows:

- All bookings count
- Upcoming bookings count
- Check-ins today
- Total booked value
- Upcoming booking table with backend pagination
- 5 rows per page
- Showing `1–5 of N`
- Previous, page numbers, and Next
- Previous/Next disabled at the ends
- Delete confirmation
- Last-row deletion moves to previous page

### 8.3 Bookings

Staff can:

- Search bookings by guest name or mobile across all bookings.
- Search resets to page 1.
- View 5 rows per page with backend pagination.
- View guest, mobile, room type name, room count, dates, and total.
- Delete a booking.

Deletion is permanent.

### 8.4 Rooms

Staff can:

- View room availability at the top.
- Add a room from the top Add room button.
- Use one collapsible card per room type.
- Edit a card with the Edit button.
- Save one merged pricing/occupancy form per card.
- Delete from a secondary red button with confirmation.
- View availability for date ranges.

The card header shows room name, price/night, total rooms, and max adults.

Important:

- `ROOM_COUNT` controls configured quantity. For Whole Villa, it is chargeable units.
- Changing `ROOM_COUNT` below existing upcoming bookings is blocked.
- Price, max adults, extra-adult toggle, extra charge, and max extra adults are read from SQL.
- Extra charge and max extra adults appear only when extra adults are on.
- The API recalculates required rooms, extra adults, nights, and total.

### 8.5 Website content

Staff can edit:

- Facilities
- Address
- Phone
- Email
- Map embed URL
- Google Maps link

Facilities are entered one per line:

```text
Swimming pool | Pool access for Deluxe rooms.
Extra beds | Extra beds are provided.
```

After editing, press **Save website**.

### 8.6 Images

Staff can:

- Upload JPG, PNG, or WebP.
- Upload maximum 5 MB per file.
- Add gallery images.
- Add hero images.
- Replace room images.
- Replace home image.
- Upload/update special offer image.
- Delete hero images.
- Reorder hero images.

For non-offer-image uploads:

- Upload first.
- Press **Save website** to publish.

Offer image upload is published immediately.

### 8.7 Special offers

Staff can:

- Enable/disable offer.
- Set offer title.
- Set description.
- Set start date.
- Set end date.
- Set button text.
- Upload offer image.

The offer modal appears only when:

- Offer is enabled.
- Start date exists.
- End date exists.
- Today is within the inclusive date range.

Dates use the Asia/Kolkata timezone.

Closing the modal hides it for the current page session.

---

## 9. Website content and database

### 9.1 Website content

Website content is stored in SQL table `sitecontent`.

The API reads row `id=1`.

The content JSON includes:

- Facilities
- Contact
- Images
- Hero images
- Offer

### 9.2 Rooms

SQL table `roomslist` stores:

- Room ID
- Room name
- Price
- Room count
- Other room fields

### 9.3 Bookings

SQL table `orderrooms` stores:

- Guest name
- Email
- Mobile
- Room type
- Check-in
- Check-out
- Room quantity
- Adults
- Children
- Price
- Total
- Payment ID
- Number of nights

Mixed-room booking creates one row per room type.

### 9.4 Users

SQL table `users` is created by startup setup.

Current login authentication uses environment variables:

- `ADMIN_USER`
- `ADMIN_PASSWORD`
- `JWT_SECRET`

The `users` table is not currently used by login.

---

## 10. API responsibilities

The backend API is responsible for:

- Availability calculation
- Booking validation
- Database room price and occupancy settings
- Room count limits
- Required-room calculation
- Extra-adult calculation
- Guest capacity
- Booking creation
- Mixed-room booking rows
- SQL transaction and application lock
- Admin login/JWT
- Admin authorization
- Website content
- Offer enabled flag
- Image upload validation
- Confirmation email

The frontend validates UX behavior, but the API is the final authority.

---

## 11. Deployment

### 11.1 Website

The website is built with Vite.

Production build:

```text
npm run build
```

Output:

```text
dist/
```

The website can be deployed to Vercel or another static host.

### 11.2 API

The API runs with:

```text
npm start
```

The API should be deployed to a Node.js server or cloud service.

### 11.3 Environment

Website environment:

- `VITE_API_URL`: API base URL
- `VITE_UPI_ID`: UPI ID displayed in booking form

API environment:

- SQL host/user/password/database/port
- Server port
- Gmail user/app password
- Admin username/password
- JWT secret

Changing frontend environment variables requires a rebuild/redeploy.

### 11.4 CORS

The API currently allows CORS from all origins.

For production, CORS should be restricted to the actual website domain.

---

## 12. Security

### 12.1 Secrets

Never place these in frontend environment variables:

- SQL password
- Gmail app password
- Admin password
- JWT secret

Frontend `VITE_*` variables are visible to browser users.

### 12.2 Admin

- Use a strong admin password.
- Use a long random JWT secret.
- Change default credentials.
- Keep `.env` out of source control.
- Use HTTPS.

### 12.3 API

The API:

- Verifies admin JWT.
- Limits login attempts.
- Uses timing-safe credential comparison.
- Recalculates price from database.
- Validates availability and room count.

---

## 13. Support and troubleshooting

### Website cannot load rooms

Check:

- API is running.
- `VITE_API_URL` is correct.
- CORS is allowed.
- SQL database is reachable.
- `/roomlist` returns data.

### Booking availability fails

Check:

- Check-in/check-out dates.
- SQL `orderrooms` data.
- `ROOM_COUNT`.
- API `/availability`.
- SQL application lock support.

### Admin login fails

Check:

- `ADMIN_USER`
- `ADMIN_PASSWORD`
- `JWT_SECRET`
- API is running.
- Login attempt limit.

### Admin session expired

Log in again. JWT expires after 8 hours.

### Image upload fails

Check:

- File is JPG, PNG, or WebP.
- File is 5 MB or smaller.
- Admin JWT is valid.
- API upload folder is writable.
- Persistent storage is used on serverless/cloud deployments.

### Offer modal does not appear

Check:

- Offer enabled.
- Start/end dates.
- Today is within range.
- Modal was not closed for current page session.
- `/content` returns offer data.

### Booking saved but email missing

Check:

- Gmail app password.
- `EMAIL_USER`.
- `EMAIL_PASS`.
- Gmail account security settings.
- API email error logs.
- Booking list for saved row.

---

## 14. Current limitations

1. **Whole Villa mixed booking**
   - Whole Villa (room type 1) cannot be mixed with Deluxe/Classic in one booking.

2. **Mixed-room database transaction**
   - Mixed booking creates one row per room type.
   - The API wraps all rows in a SQL transaction.
   - Failure rolls back the transaction.

3. **Users table**
   - `users` table exists, but current login uses environment variables.

4. **Payment**
   - Current flow is Pay at Hotel.
   - No online payment gateway is integrated.

5. **Upload persistence**
   - Serverless/container deployments require persistent storage for `uploads/`.

6. **CORS**
   - Current API allows all origins.
   - Production should restrict CORS.

7. **Email**
   - Gmail app password and account settings are required.
   - Email failure does not delete a saved booking.

---

## 15. Client handover checklist

Before final handover:

- Confirm SQL database credentials.
- Confirm `ROOM_COUNT` values.
- Confirm Whole Villa `ROOM_COUNT` is the number of chargeable units.
- Confirm max adults, extra-adult toggle, extra charge, and max extra adults.
- Confirm room prices.
- Confirm room type IDs:
  - 1: Whole Villa
  - 2: Deluxe
  - 3: Classic
- Confirm admin username/password.
- Confirm JWT secret.
- Confirm Gmail app password.
- Confirm frontend API URL.
- Confirm UPI ID.
- Confirm website address/phone/email.
- Confirm Google Maps embed/link.
- Confirm hero/gallery/room images.
- Confirm special offer dates.
- Test single-room booking.
- Test mixed-room booking.
- Test Adults increase.
- Test Adults decrease.
- Test manual quantity reduction block.
- Test availability sold-out.
- Test email success/failure.
- Test admin login/logout.
- Test admin room update.
- Test admin image upload.
- Test `/admin` deployment rewrite.
- Backup SQL database.
- Backup uploaded files.

---

## 16. Glossary

- **API**: Backend HTTP service that communicates with SQL and frontend.
- **JWT**: Login token used for admin authorization.
- **ROOM_COUNT**: Configured quantity available for a room type. For Whole Villa, chargeable units.
- **Mixed booking**: One booking containing more than one room type.
- **Items**: API array containing each room type and quantity.
- **Availability**: Number of rooms still available for selected dates.
- **CORS**: Browser permission rule for frontend/API communication.
- **SPA**: Single-page application where navigation is handled by one HTML page.
- **Vite**: Frontend build tool.
- **SQL Server**: Database used for rooms, bookings, content, and users.
- **UPI**: Payment ID/display used by the booking form.
- **Pay at Hotel**: Current booking payment mode.

---

## 17. Final client note

The current system supports:

- Public villa website.
- Room quantity controls.
- Mixed room types.
- Adult-based automatic room quantity.
- Availability checks.
- Database price calculation.
- Booking creation.
- Confirmation email.
- Admin dashboard.
- Website content/image management.
- Special offers.

The client should confirm the Whole Villa mixed-booking limitation before final production launch.
