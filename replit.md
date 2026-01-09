# Dome Vendor App

## Overview
This is an Angular 16 web application for Dome Web Booking. It's a vendor-facing application that appears to integrate with Stripe for payment processing.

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

## Recent Changes
- 2026-01-09: Configured for Replit environment (port 5000, disabled host check)
