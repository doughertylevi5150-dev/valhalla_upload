# Hark Auto Glass

A responsive mobile auto glass repair scheduling demo. Customers can review service types, enter vehicle and contact details, choose a date and arrival window, and view or remove appointment requests saved in their browser.

## Run locally

Requirements: Node.js 18 or newer.

```bash
npm install
npm start
```

Open <http://localhost:3000>. The health check is available at `/health`.

## Demo notes

- Appointment requests are stored only in the current browser using `localStorage`.
- No booking information is sent to a technician or repair provider; the confirmation explains this.
- Availability is a local demonstration and does not reflect a live dispatch calendar.
- Prices are starting estimates, not guaranteed quotes.
- For production bookings, connect a secure backend and dispatch calendar, configure real service pricing, and add appropriate privacy and payment handling.
