# Travio Frontend

A React + Vite frontend prototype for the Travio bus ticketing and payment platform.

## Included
- Editorial-inspired Travio brand direction
- Light and dark themes
- Responsive homepage and route discovery
- Bus search results and filters
- Interactive seat selection
- Passenger form validation
- Simulated payment flow (no real payment processing)
- Booking confirmation and downloadable demo ticket
- My Bookings page (in-memory during the session)
- About page

## Run locally

Requirements: Node.js 18+ and npm.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite, usually http://localhost:5173.

To create a production build:

```bash
npm run build
```

## Important prototype notes
- Bus inventory is sample frontend data.
- Booking records are held in React state and are not persisted after refresh.
- Payment is simulated. No payment gateway is connected and no money is collected.
- The app is not connected to FastAPI or PostgreSQL yet.
- The next development step is to replace sample data with API calls and connect the booking workflow to the backend.

## Suggested future API integration
Keep the frontend API layer separate. Suggested endpoints:
- `GET /api/buses?from=&to=&date=`
- `GET /api/buses/{bus_id}/seats`
- `POST /api/bookings`
- `POST /api/payments/confirm` (only after implementing a real or explicitly simulated backend flow)
- `GET /api/bookings/{booking_id}`
