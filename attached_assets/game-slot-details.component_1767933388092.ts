import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DomeServiceService } from '../shared/service/dome-service.service';
import { MatDialog } from '@angular/material/dialog';
import { SportSelectionDialogComponent } from '../sport-selection-dialog/sport-selection-dialog.component';
import { NgxUiLoaderService } from 'ngx-ui-loader';

interface SelectedSlot {
  fieldName: string;
  slotLabel: string;
  displayRange: string;
  startTime24: string;
  endTime24: string;
  durationMinutes: number;
  selectedSport?: string;
  isInitialPair?: boolean;
}

const MULTI_SPORT_COURTS = ['Court 19', 'Court 20', 'Court 21', 'Court 22'];
const MULTI_SPORT_OPTIONS = ['Badminton', 'Pickleball'];
const MIN_SLOTS = 2;
const MAX_SLOTS = 6;

@Component({
  selector: 'app-game-slot-details',
  templateUrl: './game-slot-details.component.html',
  styleUrls: ['./game-slot-details.component.scss']
})
export class GameSlotDetailsComponent {
  startDate = new Date();
  minDate = new Date();
  endDate = new Date('9999-12-31');
  dateSliderValue = 0;
  maxDays = 0;
  selectedDate = new Date();
  bookingsDate = (new Date(this.selectedDate)).toLocaleDateString('en-CA');
  minDateMatches = true;
  maxDateMatches = false;
  todayBookings = 0;
  monthBookings = 0;
  courts: any[] = [];
  statusData: any = [];
  game_slot_data: any = [];
  game_name: any = '';
  dayType: any;
  timeSlots: any = [];
  nonConvertionalTimeslots: any = [];
  views = ['Calendar', 'Court'];
  bookingTypes = ['Create New', 'Update']
  gameSelectedBookingView = 'Calendar';
  selectedBookingType = 'Create New';
  bookings: any[] = [];
  filteredBookings: any[] = [];
  venueId: any = '';
  allcourts: any = [];
  gameDetails: any = [];
  selectedSlots: SelectedSlot[] = [];

  constructor(private domeService: DomeServiceService, private ngxLoader: NgxUiLoaderService, private dialog: MatDialog, private route: ActivatedRoute, private router: Router) {
  }

  ngOnInit() {
    this.maxDays = this.diffDays(this.startDate, this.endDate);
    this.ngxLoader.start();
    this.route.queryParams.subscribe(params => {
      this.game_name = params['name'];
      this.domeService.venueDetails(this.domeService.venueId).subscribe({
        next: (details: any) => {
          this.game_slot_data = details?.slots_data.games.find((game: any) => game.name === this.game_name);
          this.allcourts = this.game_slot_data?.fields;
          this.bookings = details?.booking_details;
          this.filteredBookings = this.bookings;
          this.venueId = details?.venueId;
          this.gameDetails = (details?.venueDetails?.availableGames).find((game: any) => game.name === this.game_name);
          this.domeService.setgameDetails(this.gameDetails);
          this.resetToToday();
        },
        error: (err: any) => {
          console.error('Error:', err);
          this.ngxLoader.stop();
        }
      });
    });
  }

  getBookingsDetails(venueId: any) {
    this.ngxLoader.start();
    this.domeService.getBookingDetails(venueId, this.bookingsDate, this.game_name).subscribe({
      next: (details) => {
        this.courts = details?.fieldData;
        this.todayBookings = this.courts.reduce((sum, court) => sum + court.fieldTimings?.Booked.length, 0);
        this.statusData = this.getSlotsWithCourtsStatus(this.courts);
        this.ngxLoader.stop();
      },
      error: (err: any) => {
        console.error('Error:', err);
        this.ngxLoader.stop();
      }
    });
  }

  get activePosition() {
    return this.views.indexOf(this.gameSelectedBookingView) * (100 / this.views.length);
  }

  gameSessionBookingView(view: string) {
    this.gameSelectedBookingView = view;
    if (view === 'Court') {
      this.router.navigate(['/vision-badminton/slotbooking'], {
        state: { game_name: this.game_name, type: 'Create New' }
      });
    }
  }

  get activeBookingPosition() {
    return this.bookingTypes.indexOf(this.selectedBookingType) * (100 / this.bookingTypes.length);
  }

  clickBookingType(type: any) {
    this.selectedBookingType = type;
    if (this.selectedBookingType === 'Update') {
      this.ngxLoader.start();
      this.applyDateFilterForBookings();
      this.ngxLoader.stop();
    }
    else {
      this.getTimeSlots();
      this.getBookingsDetails(this.venueId);
    }
  }

  onDateSliderChange(value: number) {
    this.selectedDate = new Date(this.startDate);
    this.selectedDate.setDate(this.startDate.getDate() + value);
    this.bookingsDate = (new Date(this.selectedDate)).toLocaleDateString('en-CA');
    if (this.selectedBookingType === 'Update') {
      this.applyDateFilterForBookings();
    }
    else {
      this.getTimeSlots();
      this.getBookingsDetails(this.venueId);
    }
  }

  onDateChange(date: any) {
    this.minDateMatches = false;
    this.maxDateMatches = false;
    this.dateSliderValue = this.diffDays(new Date(), date) + 1;
    if (this.dateSliderValue === 0) {
      this.minDateMatches = true;
    }
    if (this.dateSliderValue === this.maxDays) {
      this.maxDateMatches = true;
    }
    this.selectedDate = new Date(date);
    this.bookingsDate = (new Date(this.selectedDate)).toLocaleDateString('en-CA');
    if (this.selectedBookingType === 'Update') {
      this.applyDateFilterForBookings();
    }
    else {
      this.getTimeSlots();
      this.getBookingsDetails(this.venueId);
    }
  }

  resetToToday() {
    const today = new Date();
    this.minDateMatches = true;
    this.maxDateMatches = false;
    if (today < this.startDate) {
      this.dateSliderValue = 0;
    } else if (today > this.endDate) {
      this.dateSliderValue = this.maxDays;
    } else {
      this.dateSliderValue = this.diffDays(this.startDate, today);
    }
    this.onDateSliderChange(this.dateSliderValue);
  }

  diffDays(start: Date, end: Date) {
    const diff = end.getTime() - start.getTime();
    return Math.floor(diff / (1000 * 60 * 60 * 24));
  }

  incDate() {
    if (this.dateSliderValue < this.maxDays) {
      this.maxDateMatches = false;
      this.minDateMatches = false;
      this.dateSliderValue++;
      this.onDateSliderChange(this.dateSliderValue);
      if (this.dateSliderValue === this.maxDays) {
        this.maxDateMatches = true;
      }
    }
  }

  decDate() {
    if (this.dateSliderValue > 0) {
      this.minDateMatches = false;
      this.maxDateMatches = false;
      this.dateSliderValue--;
      this.onDateSliderChange(this.dateSliderValue);
    }
    if (this.dateSliderValue === 0) {
      this.minDateMatches = true;
    }
  }

  overlaps(slotStart: Date, slotEnd: Date, bookStart: Date, bookEnd: Date): boolean {
    return slotStart < bookEnd && slotEnd > bookStart;
  }

  getSlotsWithCourtsStatus(courts: any[]) {
    return this.nonConvertionalTimeslots?.map((slot: any) => {
      const [startDate, endDate] = slot.split("-");
      const startTrimmed = startDate.trim();
      const endTrimmed = endDate.trim();
      const slotStart = new Date(`${this.bookingsDate}T${startTrimmed}`);
      const slotEnd = new Date(`${this.bookingsDate}T${endTrimmed}`);
      const courtsStatus = courts?.map(court => {
        const isBooked = court?.fieldTimings?.Booked?.some((booking: any) => {
          const [bookingStart, bookingEnd] = booking.split(/-(?=\d{4}-\d{2}-\d{2}T)/);
          const bookStart = new Date(bookingStart);
          const bookEnd = new Date(bookingEnd);
          return this.overlaps(slotStart, slotEnd, bookStart, bookEnd);
        });
        return {
          fieldName: court.fieldName,
          gameName: this.game_name,
          status: isBooked ? "Booked" : "Available"
        };
      });
      return {
        slot: this.convertTo12h(slot),
        startTime24: startTrimmed,
        endTime24: endTrimmed,
        slotRangeDisplay: `${this.formatTo12Hour(startTrimmed)} - ${this.formatTo12Hour(endTrimmed)}`,
        durationMinutes: this.calculateDurationMinutes(startTrimmed, endTrimmed),
        courts: courtsStatus
      };
    });
  }

  getTimeSlots() {
    this.timeSlots = [];
    const day = new Date(this.selectedDate).getDay();
    this.dayType = (day === 0 || day === 6) ? 'weekend' : 'weekday';
    this.nonConvertionalTimeslots = (this.game_slot_data?.fields[0]?.timings[this.dayType].all_timings);
    this.timeSlots = this.nonConvertionalTimeslots?.map(this.convertTo12h);
  }

  convertTo12h(timeRange: string): string {
    const first = timeRange.split('-')[0];
    const date = new Date(`9999-01-01T${first}`);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  }

  formatTo12Hour(time24: string): string {
    const date = new Date(`9999-01-01T${time24}`);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  }

  calculateDurationMinutes(startTime: string, endTime: string): number {
    const start = new Date(`9999-01-01T${startTime}`);
    const end = new Date(`9999-01-01T${endTime}`);
    return Math.max(0, (end.getTime() - start.getTime()) / (1000 * 60));
  }

  getNextHour(time: any) {
    const date = new Date("9999-01-01 " + time);
    date.setMinutes(date.getMinutes() + 30);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit', minute: '2-digit',
      hour12: true
    });
  }

  applyDateFilterForBookings() {
    if (!this.selectedDate) {
      this.filteredBookings = this.bookings;
      return;
    }
    this.filteredBookings = this.bookings?.filter(booking =>
      this.toDateOnlyString(booking?.booking_details?.startTime) === this.bookingsDate &&
      booking?.booking_details?.gameName === this.game_name
    );
    this.todayBookings = (this.filteredBookings.filter((booking: any) =>
      booking.booking_details.bookingStatus === 'Booked')).length;
  }

  toDateOnlyString(date: any): string {
    return date.split("T")[0];
  }

  getTime(date: any) {
    const dateTime = new Date(date);
    return dateTime.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  }

  bookSlot(courtName: any, timeSlot: any) {
    this.domeService.slotBookingFormData = {
      "gameName": this.game_name,
      "slotTime": this.to24HourFormat(timeSlot),
      "courtValue": [courtName],
      "durationValue": 30,
      "slotDateValue": this.bookingsDate
    };
    const dateTimeRange = this.generatingDateTimeRange(this.bookingsDate,
      this.to24HourFormat(timeSlot), 30);
    this.router.navigate(['/vision-badminton/completeYourBooking'], {
      state: { slotBookingForm: this.domeService.slotBookingFormData, dateTimeRange: dateTimeRange, dayType: this.dayType, bookingType: 'single' }
    });
  }

  generatingDateTimeRange(date: any, startTime: any, duration: any): string {
    const [hours, minutes] = startTime.split(':').map(Number);
    const start = new Date(date + 'T00:00:00');
    start.setHours(hours, minutes, 0, 0);
    const end = new Date(start.getTime() + duration * 60 * 1000);
    const toIsoTime = (d: Date) =>
      `${d.getFullYear()}-${d.getMonth() + 1}`.padStart(7, '0') +
      `-${d.getDate().toString().padStart(2, '0')}T` +
      `${d.getHours().toString().padStart(2, '0')}:` +
      `${d.getMinutes().toString().padStart(2, '0')}:00`;
    return `${toIsoTime(start)}-${toIsoTime(end)}` as string;
  }

  to24HourFormat(time12h: string): string {
    const date = new Date(`${this.bookingsDate} ${time12h}`);
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = date.getMinutes().toString().padStart(2, "0");
    const seconds = date.getSeconds().toString().padStart(2, "0");
    return `${hours}:${minutes}:${seconds}`;
  }

  // updateBooking(bookingDetails: any) {
  //   const slotDetails = {
  //     "gameName": bookingDetails?.gameName,
  //     "startTime": bookingDetails?.startTime,
  //     "courtValue": bookingDetails?.fieldName,
  //     "durationValue": bookingDetails?.totalDuration * 60,
  //     "slotDateValue": this.bookingsDate
  //   };
  //   this.router.navigate(['/vision-badminton/slotbooking'], {
  //     state: { slotBookingData: slotDetails, type: 'update' }
  //   });
  // }

  // cancelBooking(bookingId: any) {
  //   const dialogRef = this.dialog.open(ConfirmationPopoverComponent, {
  //     autoFocus: false,
  //     width: '390px',
  //     disableClose: true,
  //     panelClass: 'confirmation-popover-container',
  //     data: { type: 'cancel' }
  //   });
  //   document.querySelector('.dome-container')?.classList.add('blur');
  //   dialogRef.afterClosed().subscribe(result => {
  //     document.querySelector('.dome-container')?.classList.remove('blur');
  //     if (result) {
  //       if (result.type === 'cancel') {
  //         this.domeService.cancelBooking(bookingId).subscribe({
  //           next: (res: any) => {
  //             this.domeService.showSuccess('Booking Cancelled Successfully');
  //             this.router.navigate(['/vision-badminton/dashboard'], {
  //               queryParams: { name: this.game_name }
  //             });
  //             window.location.reload();
  //           },
  //           error: (err: any) => {
  //             console.error('Error:', err.error.error);
  //             this.domeService.showError(err.error.error);
  //           }
  //         });
  //       }
  //     }
  //   });
  // }

  isFutureTime(startTime24: string): boolean {
    const currentDate = new Date();
    const slotTime = new Date(`${this.bookingsDate}T${startTime24}`);
    return slotTime > currentDate;
  }

  isMultiSportCourt(fieldName: string): boolean {
    return MULTI_SPORT_COURTS.includes(fieldName);
  }

  toggleSlotSelection(slotData: any, court: any) {
    const courtSlots = this.getCourtSlots(court.fieldName);
    const existingIndex = this.selectedSlots.findIndex(
      slot => slot.fieldName === court.fieldName && slot.startTime24 === slotData.startTime24
    );
    if (existingIndex > -1) {
      this.handleSlotDeselection(slotData, court, courtSlots);
      return;
    }
    if (!this.canSelectSlot(slotData, court)) {
      return;
    }
    if (courtSlots.length >= MAX_SLOTS) {
      this.domeService.showError(`Maximum ${MAX_SLOTS} slots (3 hours) allowed per court`);
      return;
    }
    if (courtSlots.length === 0) {
      this.handleInitialSlotSelection(slotData, court);
    } else {
      this.handleAdditionalSlotSelection(slotData, court, courtSlots);
    }
  }

  getCourtSlots(fieldName: string): SelectedSlot[] {
    return this.selectedSlots.filter(slot => slot.fieldName === fieldName);
  }

  handleSlotDeselection(slotData: any, court: any, courtSlots: SelectedSlot[]) {
    const clickedSlot = courtSlots.find(s => s.startTime24 === slotData.startTime24);
    if (courtSlots.length <= MIN_SLOTS) {
      this.selectedSlots = this.selectedSlots.filter(slot => slot.fieldName !== court.fieldName);
      return;
    }
    if (clickedSlot?.isInitialPair) {
      this.selectedSlots = this.selectedSlots.filter(slot => slot.fieldName !== court.fieldName);
      return;
    }
    this.selectedSlots = this.selectedSlots.filter(
      slot => !(slot.fieldName === court.fieldName && slot.startTime24 === slotData.startTime24)
    );
  }

  handleInitialSlotSelection(slotData: any, court: any) {
    if (court.status !== 'Available' || !this.isFutureTime(slotData.startTime24)) {
      this.domeService.showError('Selected slot is not available.');
      return;
    }
    const nextSlotData = this.findNextConsecutiveSlot(slotData);
    if (!nextSlotData) {
      this.domeService.showError('Minimum 1-hour booking required. No consecutive slot available.');
      return;
    }
    const nextSlotCourt = nextSlotData.courts?.find((c: any) => c.fieldName === court.fieldName);
    if (!nextSlotCourt || nextSlotCourt.status !== 'Available' || !this.isFutureTime(nextSlotData.startTime24)) {
      this.domeService.showError('Minimum 1-hour booking required. Next slot is not available.');
      return;
    }
    if (this.isMultiSportCourt(court.fieldName)) {
      this.openSportSelectionDialogForInitialPair(slotData, nextSlotData, court);
    } else {
      this.addInitialPairToSelection(slotData, nextSlotData, court, this.game_name);
    }
  }

  handleAdditionalSlotSelection(slotData: any, court: any, courtSlots: SelectedSlot[]) {
    if (!this.isSlotAdjacentToExisting(slotData, courtSlots)) {
      this.domeService.showError('Additional slots must be adjacent to existing booking');
      return;
    }
    if (courtSlots.length >= MAX_SLOTS) {
      this.domeService.showError(`Maximum ${MAX_SLOTS} slots (3 hours) allowed per court`);
      return;
    }
    const existingSport = courtSlots[0]?.selectedSport || this.game_name;
    this.addSlotToSelection(slotData, court, existingSport, false);
  }

  findNextConsecutiveSlot(currentSlot: any): any {
    const currentIndex = this.statusData.findIndex(
      (slot: any) => slot.startTime24 === currentSlot.startTime24
    );
    if (currentIndex === -1 || currentIndex >= this.statusData.length - 1) {
      return null;
    }
    return this.statusData[currentIndex + 1];
  }

  isSlotAdjacentToExisting(slotData: any, courtSlots: SelectedSlot[]): boolean {
    if (courtSlots.length === 0) return true;
    const sortedSlots = [...courtSlots].sort((a, b) => a.startTime24.localeCompare(b.startTime24));
    const firstSlot = sortedSlots[0];
    const lastSlot = sortedSlots[sortedSlots.length - 1];
    const adjacentBeforeFirst = slotData.endTime24 === firstSlot.startTime24;
    const adjacentAfterLast = slotData.startTime24 === lastSlot.endTime24;
    return adjacentBeforeFirst || adjacentAfterLast;
  }

  findPreviousConsecutiveSlot(currentSlot: any): any {
    const currentIndex = this.statusData.findIndex(
      (slot: any) => slot.startTime24 === currentSlot.startTime24
    );
    if (currentIndex <= 0) {
      return null;
    }
    return this.statusData[currentIndex - 1];
  }

  openSportSelectionDialogForInitialPair(slotData: any, nextSlotData: any, court: any) {
    const dialogRef = this.dialog.open(SportSelectionDialogComponent, {
      width: '400px',
      disableClose: true,
      data: {
        courtName: court.fieldName,
        currentSport: this.game_name,
        availableSports: MULTI_SPORT_OPTIONS
      }
    });

    dialogRef.afterClosed().subscribe((selectedSport: string | null) => {
      if (selectedSport) {
        this.addInitialPairToSelection(slotData, nextSlotData, court, selectedSport);
      }
    });
  }

  addInitialPairToSelection(slotData: any, nextSlotData: any, court: any, sport: string) {
    this.selectedSlots.push({
      fieldName: court.fieldName,
      slotLabel: slotData.slot,
      displayRange: slotData.slotRangeDisplay,
      startTime24: slotData.startTime24,
      endTime24: slotData.endTime24,
      durationMinutes: slotData.durationMinutes || 30,
      selectedSport: sport,
      isInitialPair: true
    });
    this.selectedSlots.push({
      fieldName: court.fieldName,
      slotLabel: nextSlotData.slot,
      displayRange: nextSlotData.slotRangeDisplay,
      startTime24: nextSlotData.startTime24,
      endTime24: nextSlotData.endTime24,
      durationMinutes: nextSlotData.durationMinutes || 30,
      selectedSport: sport,
      isInitialPair: true
    });
  }

  openSportSelectionDialog(slotData: any, court: any) {
    const dialogRef = this.dialog.open(SportSelectionDialogComponent, {
      width: '400px',
      disableClose: true,
      data: {
        courtName: court.fieldName,
        currentSport: this.game_name,
        availableSports: MULTI_SPORT_OPTIONS
      }
    });

    dialogRef.afterClosed().subscribe((selectedSport: string | null) => {
      if (selectedSport) {
        this.addSlotToSelection(slotData, court, selectedSport);
      }
    });
  }

  addSlotToSelection(slotData: any, court: any, sport: string, isInitialPair: boolean = false) {
    this.selectedSlots.push({
      fieldName: court.fieldName,
      slotLabel: slotData.slot,
      displayRange: slotData.slotRangeDisplay,
      startTime24: slotData.startTime24,
      endTime24: slotData.endTime24,
      durationMinutes: slotData.durationMinutes || 30,
      selectedSport: sport,
      isInitialPair
    });
  }

  canSelectSlot(slotData: any, court: any) {
    return this.isFutureTime(slotData.startTime24) && court.status === 'Available';
  }

  isSlotSelected(slotData: any, court: any) {
    return this.selectedSlots.some(slot =>
      slot.fieldName === court.fieldName &&
      slot.startTime24 === slotData.startTime24
    );
  }

  clearCart() {
    this.selectedSlots = [];
  }

  removeSlot(fieldName: string, startTime24: string) {
    const courtSlots = this.getCourtSlots(fieldName);
    const clickedSlot = courtSlots.find(s => s.startTime24 === startTime24);
    if (courtSlots.length <= MIN_SLOTS) {
      this.selectedSlots = this.selectedSlots.filter(slot => slot.fieldName !== fieldName);
      return;
    }
    if (clickedSlot?.isInitialPair) {
      this.selectedSlots = this.selectedSlots.filter(slot => slot.fieldName !== fieldName);
      return;
    }
    this.selectedSlots = this.selectedSlots.filter(slot =>
      !(slot.fieldName === fieldName && slot.startTime24 === startTime24)
    );
  }

  bookSelectedSlots() {
    if (!this.selectedSlots.length) {
      return;
    }
    const selectedSlotsPayload = this.selectedSlots.map(slot => ({
      fieldName: slot.fieldName,
      slotLabel: slot.slotLabel,
      startTime24: slot.startTime24,
      endTime24: slot.endTime24,
      durationMinutes: slot.durationMinutes,
      displayRange: slot.displayRange,
      selectedSport: slot.selectedSport || this.game_name
    }));
    const bookingType = selectedSlotsPayload.length > 1 ? 'multiCalendar' : 'single';
    const dateTimeRanges = selectedSlotsPayload.map(slot =>
      this.generatingDateTimeRange(this.bookingsDate, slot.startTime24, slot.durationMinutes)
    );
    this.domeService.slotBookingFormData = {
      "gameName": this.game_name,
      "slotDateValue": this.bookingsDate,
      "selectedSlots": selectedSlotsPayload
    };
    this.router.navigate(['/vision-badminton/completeYourBooking'], {
      state: {
        slotBookingForm: this.domeService.slotBookingFormData,
        dateTimeRanges,
        dayType: this.dayType,
        bookingType
      }
    });
  }
}
