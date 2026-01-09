# Dome Vendor App

## Overview
This is an Angular 16 web application for Dome Web Booking. It's a vendor-facing application that integrates with Stripe for payment processing.

## Project Structure
- `src/` - Angular source code
- `angular.json` - Angular CLI configuration
- `package.json` - Node.js dependencies and scripts
- `firebase.json` - Firebase hosting configuration

## Development
The development server runs on port 5000 with the following command:
```bash
npm run start
```

This uses Angular CLI (`ng serve`) configured to:
- Host: 0.0.0.0
- Port: 5000
- Disable host check (for Replit proxy compatibility)

## Build
To build for production:
```bash
npm run build
```

Output is generated in `dist/dome-vendor-app/`

## Dependencies
Key frameworks and libraries:
- Angular 16.2
- Angular Material + CDK
- PrimeNG UI components
- ngx-toastr for notifications
- ngx-ui-loader for loading indicators
- Stripe.js for payments

## Features

### Multi-Sport Courts (Courts 19, 20, 21, 22)
These courts support both Badminton and Pickleball bookings:
- When a facility selects a slot on these courts, a sport selection dialog appears
- Users can choose between Badminton or Pickleball
- Pricing is automatically calculated based on the selected sport's rates
- The selected sport is displayed in the cart and booking summary
- Each booking is recorded with the correct sport type and pricing

Implementation files:
- `src/app/sport-selection-dialog/` - Sport selection dialog component
- `src/app/game-slot-details/game-slot-details.component.ts` - Contains multi-sport court logic
- `src/app/booking-details/booking-details.component.ts` - Handles sport-based pricing

### Booking Duration Constraints
- **Minimum booking**: 1 hour (2 consecutive 30-minute slots)
- **Maximum booking**: 3 hours (6 slots) per court
- When selecting first slot, the next consecutive slot is automatically selected
- Deselecting any slot from the initial 1-hour pair removes all slots for that court
- After initial hour, additional 30-minute slots can be added/removed individually
- Additional slots must be adjacent to existing booking (no gaps)

## Recent Changes
- 2026-01-09: Added booking duration constraints (min 1 hour, max 3 hours, auto-select consecutive slots)
- 2026-01-09: Updated multi-sport court column headers to show "Badminton / Pickleball" and fixed "Back to change slot" navigation to return to original calendar view
- 2026-01-09: Added multi-sport court feature for Courts 19, 20, 21, and 22 (Badminton/Pickleball selection)
- 2026-01-09: Configured for Replit environment (port 5000, disabled host check)
