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
- **Minimum booking**: 1 hour (2 consecutive 30-minute slots) per booking
- **Maximum booking**: 3 hours (6 slots) per booking
- When selecting first slot for a new booking, the next consecutive slot is automatically selected
- Multiple separate bookings can be created on the same court (non-contiguous selections allowed)
- Each contiguous booking group is treated independently for min/max validation
- Deselecting any slot from a booking group with only 2 slots removes the entire group
- After initial hour, additional 30-minute slots can be added/removed individually from ends of that booking
- Slots can only be removed from the beginning or end of each booking group

### Multi-Court Booking Constraints
- When booking multiple courts, all courts must use the same time slot
- Once a time slot is selected on the first court, only that same time slot range can be selected on other courts
- When adding a new court, all anchor time slots are automatically selected if available
- Booking details page shows unified time and duration for multi-court bookings with same time slots

### Consolidated Booking Creation
When creating bookings from the Calendar view:
- **Single Court**: Consecutive slots on the same court are consolidated into ONE booking with one booking ID
  - Applies to bookings of 60, 90, 120, 150, or 180 minutes
  - Combined duration and pricing calculated from all selected slots
- **Multi-Court Bookings**: Each court gets its own separate booking with:
  - Separate booking ID per court
  - Proportional pricing based on each court's duration
- **Non-consecutive slots**: Treated as separate bookings even on the same court

Implementation:
- `src/app/booking-details/booking-details.component.ts` - Contains `consolidateSlotsByCourt()` method

### Payment Status Tracking
- Bookings display a "Payment" field in Update Booking view
- User web app bookings (where payment is made online) show "Completed" payment status
- Vendor dashboard bookings (`isBookedByVendor === true`) show "Pending" payment status by default
- "Payment received" button (grey) appears for pending vendor bookings
- Clicking the button updates payment status from "Pending" to "Completed"
- Payment status persists in browser localStorage (same device/browser only)
- No backend API calls are made for payment status updates

### Export Bookings to Excel
- "Export to Excel" button appears in Update Bookings view header
- Exports bookings for the selected date's month to an Excel file
- Excel file contains two sheets:
  - **Booking List**: Tabular format with all booking details (ID, date, time, court, sport, customer, contact, status, payment, duration, price)
  - **Calendar View**: Monthly grid showing bookings by day
- Payment status in export reflects localStorage-stored status

Implementation files:
- `src/app/shared/service/booking-export.service.ts` - Export logic
- Uses SheetJS (xlsx) and file-saver libraries

### Repeat Booking Feature
The booking details page includes a "Repeat" dropdown to create recurring bookings:
- **None**: Single booking (default)
- **Daily**: Options for Monday-Friday, Saturday-Sunday, or Every X days
- **Weekly**: Every X weeks on selected days of the week
- **Monthly**: Every X months on the Nth weekday (e.g., 2nd Sunday)

Each repeat option includes:
- **End options**: End by specific date or after X occurrences
- **Exceptions**: Select dates to exclude from the repeat pattern
- **Repeat Summary**: Shows calculated occurrence dates

Dynamic Pricing:
- Pricing updates dynamically based on occurrence dates
- Weekday vs weekend rates applied per occurrence
- Peak vs non-peak hour rates factored in for each occurrence
- Booking Summary shows breakdown: weekday count/total and weekend count/total
- Total pricing recalculates automatically when repeat options change

Booking Creation:
- Each occurrence creates a separate booking ID per court
- Each booking ID has its own calculated price based on that date's rates
- All bookings in a repeat series share a common `repeatBookingGroup` identifier

Implementation files:
- `src/app/repeat-booking/repeat-booking.component.ts` - Repeat booking logic and pricing calculation
- `src/app/repeat-booking/repeat-booking.component.html` - UI template
- `src/app/repeat-booking/repeat-booking.component.scss` - Styling
- `src/app/booking-details/booking-details.component.ts` - Booking creation with repeat support

## Version
Current version: V1.1 (displayed on home screen after login)

## Recent Changes
- 2026-02-11: Updated facility ID from 6952c1164b0c31653daf31ef to 6984b67bad614abe53db2a4d to match mobile app
- 2026-02-11: Updated owner_id in booking payload to 6984b70859805829332419ba (new venue owner)
- 2026-02-11: Added paymentIntentId and paymentIntentUpdated fields to booking creation payload (required by new schema)
- 2026-02-11: Changed notes field from null to empty string to match required schema type
- 2026-01-22: Added version number (V1.1) display on landing page after login
- 2026-01-22: Fixed AM/PM time display in Booking Summary during Modify flow (slotTime now uses 24-hour format)
- 2026-01-22: Fixed Booking Summary for modify flow - correct sport display, single date line, proper AM/PM time formatting
- 2026-01-22: Fixed Sports field to show actual sport (Pickleball) instead of Badminton for Pickleball modifications
- 2026-01-22: Courts 1-18 now show in grey (unavailable) for Pickleball modifications on multi-sport courts
- 2026-01-22: Current booking court now shows orange and is excluded from court dropdown during modifications
- 2026-01-22: Fixed modify booking for Pickleball on multi-sport courts (19-22) to show Badminton layout with courts 19-22 selectable only
- 2026-01-20: Added day and date display to Booking Summary (e.g., "Thursday, January 22, 2026")
- 2026-01-20: Added dynamic pricing for repeat bookings with weekday/weekend and peak/non-peak rate calculations per occurrence
- 2026-01-20: Updated booking creation to generate separate booking IDs per court per occurrence with repeatBookingGroup identifier
- 2026-01-20: Fixed repeat booking date parsing to use local dates (no timezone offset issues)
- 2026-01-20: Added Repeat Booking feature with Daily/Weekly/Monthly options, exceptions, and occurrence summary
- 2026-01-12: Fixed calendar view to block multi-sport court slots when booked for Pickleball (merges Pickleball bookings into Badminton view)
- 2026-01-12: Fixed Update Booking to show actual sport name (Pickleball/Badminton) instead of current view name
- 2026-01-12: Fixed multi-sport court filter to use fieldName fallback for proper booking categorization
- 2026-01-12: Updated booking success page - expanded box, changed Venue to Facility: Vision Badminton
- 2026-01-12: Updated booking success page to show Sport, Facility, Court, Date, Time on separate lines
- 2026-01-12: Fixed booking details page to show combined time range for single-court consecutive slots
- 2026-01-12: Fixed multi-sport court bookings (19-22) to always show in Badminton view regardless of sport played
- 2026-01-12: Fixed booking consolidation - consecutive slots on same court now create ONE booking with single ID
- 2026-01-12: Added row height formatting to Excel export (25pt for List, 40pt for Calendar)
- 2026-01-12: Added export bookings to Excel feature with list and calendar format sheets
- 2026-01-12: Added payment status tracking with "Payment received" button for vendor bookings
- 2026-01-12: Changed vendor booking success message from "Payment Successful" to "Booking Successful"
- 2026-01-11: Fixed payment success message to show correct total booking duration
- 2026-01-11: Fixed "This Month's Bookings" to count number of bookings instead of total hours
- 2026-01-09: Updated booking logic to allow multiple separate bookings per court (removed adjacency restriction for new bookings)
- 2026-01-09: Added booking duration constraints (min 1 hour, max 3 hours per booking, auto-select consecutive slots)
- 2026-01-09: Updated multi-sport court column headers to show "Badminton / Pickleball" and fixed "Back to change slot" navigation to return to original calendar view
- 2026-01-09: Added multi-sport court feature for Courts 19, 20, 21, and 22 (Badminton/Pickleball selection)
- 2026-01-09: Configured for Replit environment (port 5000, disabled host check)
