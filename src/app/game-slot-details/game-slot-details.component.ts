import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DomeServiceService } from '../shared/service/dome-service.service';
import { BookingExportService } from '../shared/service/booking-export.service';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmationPopoverComponent } from '../shared/confirmation-popover/confirmation-popover.component';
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
  endDate = new Date('9999-12-31');
  minDate = new Date();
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

  constructor(private domeService: DomeServiceService, private bookingExportService: BookingExportService, private ngxLoader: NgxUiLoaderService, private dialog: MatDialog, private route: ActivatedRoute, private router: Router) {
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
          this.applyDateFilterForBookings();
          this.calculateMonthBookings();
          this.getTimeSlots();
          this.getBookingsDetails(this.venueId);
          this.gameDetails = (details?.venueDetails?.availableGames).find((game: any) => game.name === this.game_name);
          this.domeService.setgameDetails(this.gameDetails);
        },
        error: (err: any) => { console.error('Error:', err) }
      });
    });
    this.ngxLoader.stop();
  }

  ngOnInit() {
    this.maxDays = this.diffDays(this.startDate, this.endDate);
    this.resetToToday();
  }

  getBookingsDetails(venueId: any) {
    this.ngxLoader.start();
    const multiSportCourtNumbers = ['19', '20', '21', '22'];
    
    this.domeService.getBookingDetails(venueId, this.bookingsDate, this.game_name).subscribe((details) => {
      this.courts = details?.fieldData;
      
      if (this.game_name === 'Badminton') {
        const pickleballBookingsOnMultiSport = this.bookings?.filter((booking: any) => {
          const bd = booking?.booking_details;
          if (!bd) return false;
          const bookingDate = bd.startTime?.split('T')[0];
          if (bookingDate !== this.bookingsDate) return false;
          if (bd.gameName !== 'Pickleball') return false;
          if (bd.bookingStatus !== 'Booked') return false;
          const courtLabel = bd.courtName || bd.fieldName || '';
          const courtNumber = courtLabel.replace(/\D/g, '');
          return multiSportCourtNumbers.includes(courtNumber);
        }) || [];
        
        pickleballBookingsOnMultiSport.forEach((booking: any) => {
          const bd = booking.booking_details;
          const courtLabel = bd.courtName || bd.fieldName || '';
          const matchingCourt = this.courts.find((c: any) => c.fieldName === courtLabel);
          if (matchingCourt) {
            const bookingTimeRange = `${bd.startTime}-${bd.endTime}`;
            if (!matchingCourt.fieldTimings) {
              matchingCourt.fieldTimings = { Booked: [] };
            }
            if (!matchingCourt.fieldTimings.Booked) {
              matchingCourt.fieldTimings.Booked = [];
            }
            if (!matchingCourt.fieldTimings.Booked.includes(bookingTimeRange)) {
              matchingCourt.fieldTimings.Booked.push(bookingTimeRange);
            }
          }
        });
      }
      
      this.todayBookings = this.courts.reduce((sum: number, court: any) => sum + (court.fieldTimings?.Booked?.length || 0), 0);
      this.statusData = this.getSlotsWithCourtsStatus(this.courts);
      this.ngxLoader.stop();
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
    this.ngxLoader.start();
    this.selectedDate = new Date(this.startDate);
    this.selectedDate.setDate(this.startDate.getDate() + value);
    this.bookingsDate = (new Date(this.selectedDate)).toLocaleDateString('en-CA');
    this.calculateMonthBookings();
    if (this.selectedBookingType === 'Update') {
      this.applyDateFilterForBookings();
    }
    else {
      this.getTimeSlots();
      this.getBookingsDetails(this.venueId);
    }
    this.ngxLoader.stop();
  }

  onDateChange(date: any) {
    this.ngxLoader.start();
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
    this.calculateMonthBookings();
    if (this.selectedBookingType === 'Update') {
      this.applyDateFilterForBookings();
    }
    else {
      this.getTimeSlots();
      this.getBookingsDetails(this.venueId);
    }
    this.ngxLoader.stop();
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
    const multiSportCourtNumbers = ['19', '20', '21', '22'];
    this.filteredBookings = this.bookings?.filter(booking => {
      if (this.toDateOnlyString(booking?.booking_details?.startTime) !== this.bookingsDate) {
        return false;
      }
      const bookingGameName = booking?.booking_details?.gameName;
      const courtLabel = booking?.booking_details?.courtName || booking?.booking_details?.fieldName || '';
      const courtNumber = courtLabel.replace(/\D/g, '');
      const isMultiSportCourt = multiSportCourtNumbers.includes(courtNumber);
      if (isMultiSportCourt) {
        return this.game_name === 'Badminton';
      }
      return bookingGameName === this.game_name;
    });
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

  calculateMonthBookings() {
    if (!this.bookings?.length) {
      this.monthBookings = 0;
      return;
    }
    const targetMonth = this.selectedDate.getMonth();
    const targetYear = this.selectedDate.getFullYear();
    const multiSportCourtNumbers = ['19', '20', '21', '22'];
    this.monthBookings = this.bookings.filter((booking: any) => {
      const bookingDetails = booking?.booking_details;
      if (!bookingDetails) {
        return false;
      }
      const courtLabel = bookingDetails?.courtName || bookingDetails?.fieldName || '';
      const courtNumber = courtLabel.replace(/\D/g, '');
      const isMultiSportCourt = multiSportCourtNumbers.includes(courtNumber);
      if (isMultiSportCourt) {
        if (this.game_name !== 'Badminton') return false;
      } else {
        if (bookingDetails?.gameName !== this.game_name) return false;
      }
      if (bookingDetails?.bookingStatus !== 'Booked') {
        return false;
      }
      const bookingDate = new Date(bookingDetails.startTime);
      return bookingDate.getMonth() === targetMonth && bookingDate.getFullYear() === targetYear;
    }).length;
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

  updateBooking(bookingDetails: any) {
    const slotDetails = {
      "gameName": bookingDetails?.gameName,
      "startTime": bookingDetails?.startTime,
      "courtValue": bookingDetails?.fieldName,
      "durationValue": bookingDetails?.totalDuration * 60,
      "slotDateValue": this.bookingsDate,
      "bookingID": bookingDetails?._id
    };
    this.router.navigate(['/vision-badminton/slotbooking'], {
      state: { slotBookingData: slotDetails, type: 'update' }
    });
  }

  cancelBooking(bookingId: any) {
    const dialogRef = this.dialog.open(ConfirmationPopoverComponent, {
      autoFocus: false,
      width: '390px',
      disableClose: true,
      panelClass: 'confirmation-popover-container',
      data: { type: 'cancel' }
    });
    document.querySelector('.dome-container')?.classList.add('blur');
    dialogRef.afterClosed().subscribe(result => {
      document.querySelector('.dome-container')?.classList.remove('blur');
      if (result) {
        if (result.type === 'cancel') {
          this.domeService.cancelBooking(bookingId).subscribe({
            next: (res: any) => {
              this.domeService.showSuccess('Booking Cancelled Successfully');
              this.router.navigate(['/vision-badminton/dashboard'], {
                queryParams: { name: this.game_name }
              });
              window.location.reload();
            },
            error: (err: any) => {
              console.error('Error:', err.error.error);
              this.domeService.showError(err.error.error);
            }
          });
        }
      }
    });
  }

  isFutureTime(startTime24: string): boolean {
    const currentDate = new Date();
    const slotTime = new Date(`${this.bookingsDate}T${startTime24}`);
    return slotTime > currentDate;
  }

  isMultiSportCourt(courtName: string): boolean {
    return MULTI_SPORT_COURTS.includes(courtName);
  }

  getCourtSelectedSlots(courtName: string): SelectedSlot[] {
    return this.selectedSlots.filter(slot => slot.fieldName === courtName);
  }

  findNextConsecutiveSlot(currentSlotData: any, courtName: string): any {
    const currentIndex = this.statusData.findIndex(
      (slot: any) => slot.startTime24 === currentSlotData.startTime24
    );
    if (currentIndex === -1 || currentIndex >= this.statusData.length - 1) {
      return null;
    }
    const nextSlot = this.statusData[currentIndex + 1];
    const courtStatus = nextSlot?.courts?.find((c: any) => c.fieldName === courtName);
    if (courtStatus?.status === 'Available' && this.isFutureTime(nextSlot.startTime24)) {
      return nextSlot;
    }
    return null;
  }

  findPreviousConsecutiveSlot(currentSlotData: any, courtName: string): any {
    const currentIndex = this.statusData.findIndex(
      (slot: any) => slot.startTime24 === currentSlotData.startTime24
    );
    if (currentIndex <= 0) {
      return null;
    }
    const prevSlot = this.statusData[currentIndex - 1];
    const courtStatus = prevSlot?.courts?.find((c: any) => c.fieldName === courtName);
    if (courtStatus?.status === 'Available' && this.isFutureTime(prevSlot.startTime24)) {
      return prevSlot;
    }
    return null;
  }

  isSlotAdjacentToExisting(slotData: any, courtName: string): boolean {
    const courtSlots = this.getCourtSelectedSlots(courtName);
    if (courtSlots.length === 0) {
      return true;
    }
    const slotTimes = courtSlots.map(s => s.startTime24).sort();
    const firstSlotTime = slotTimes[0];
    const lastSlotTime = slotTimes[slotTimes.length - 1];
    const currentIndex = this.statusData.findIndex(
      (slot: any) => slot.startTime24 === slotData.startTime24
    );
    const firstIndex = this.statusData.findIndex(
      (slot: any) => slot.startTime24 === firstSlotTime
    );
    const lastIndex = this.statusData.findIndex(
      (slot: any) => slot.startTime24 === lastSlotTime
    );
    return currentIndex === firstIndex - 1 || currentIndex === lastIndex + 1;
  }

  toggleSlotSelection(slotData: any, court: any) {
    if (!this.canSelectSlot(slotData, court)) {
      return;
    }
    const existingIndex = this.selectedSlots.findIndex(
      slot => slot.fieldName === court.fieldName && slot.startTime24 === slotData.startTime24
    );
    if (existingIndex > -1) {
      this.handleSlotDeselection(slotData, court, existingIndex);
      return;
    }
    if (this.isMultiSportCourt(court.fieldName)) {
      this.openSportSelectionDialog(slotData, court);
    } else {
      this.addSlotToSelection(slotData, court, this.game_name);
    }
  }

  getBookingGroupContainingSlot(slotData: any, courtName: string): any[] {
    const groups = this.getContiguousGroups(courtName);
    for (const group of groups) {
      if (group.some((s: any) => s.startTime24 === slotData.startTime24)) {
        return group;
      }
    }
    return [];
  }

  handleSlotDeselection(slotData: any, court: any, existingIndex: number) {
    const existingSlot = this.selectedSlots[existingIndex];
    const bookingGroup = this.getBookingGroupContainingSlot(slotData, court.fieldName);
    if (existingSlot.isInitialPair || bookingGroup.length <= MIN_SLOTS) {
      const groupTimes = bookingGroup.map(s => s.startTime24);
      this.selectedSlots = this.selectedSlots.filter(slot =>
        !(slot.fieldName === court.fieldName && groupTimes.includes(slot.startTime24))
      );
    } else {
      const slotTimes = bookingGroup.map(s => s.startTime24).sort();
      const firstSlotTime = slotTimes[0];
      const lastSlotTime = slotTimes[slotTimes.length - 1];
      if (slotData.startTime24 === firstSlotTime || slotData.startTime24 === lastSlotTime) {
        this.selectedSlots.splice(existingIndex, 1);
      } else {
        this.domeService.showWarning('You can only remove slots from the beginning or end of your booking');
      }
    }
  }

  openSportSelectionDialog(slotData: any, court: any) {
    const defaultSport = MULTI_SPORT_OPTIONS.includes(this.game_name) ? this.game_name : MULTI_SPORT_OPTIONS[0];
    const dialogRef = this.dialog.open(SportSelectionDialogComponent, {
      autoFocus: false,
      width: '400px',
      disableClose: true,
      panelClass: 'sport-selection-dialog-container',
      data: {
        courtName: court.fieldName,
        currentSport: defaultSport,
        availableSports: MULTI_SPORT_OPTIONS
      }
    });
    document.querySelector('.dome-container')?.classList.add('blur');
    dialogRef.afterClosed().subscribe(result => {
      document.querySelector('.dome-container')?.classList.remove('blur');
      if (result) {
        this.addSlotToSelection(slotData, court, result);
      }
    });
  }

  getBookingGroupForSlot(slotData: any, courtName: string): any[] {
    const courtSlots = this.getCourtSelectedSlots(courtName);
    if (courtSlots.length === 0) return [];
    const sortedSlots = [...courtSlots].sort((a, b) => a.startTime24.localeCompare(b.startTime24));
    const slotIndex = this.statusData.findIndex((s: any) => s.startTime24 === slotData.startTime24);
    for (let i = 0; i < sortedSlots.length; i++) {
      const selectedIndex = this.statusData.findIndex((s: any) => s.startTime24 === sortedSlots[i].startTime24);
      if (selectedIndex === slotIndex - 1 || selectedIndex === slotIndex + 1) {
        const group: any[] = [sortedSlots[i]];
        let left = selectedIndex - 1;
        let right = selectedIndex + 1;
        while (left >= 0) {
          const leftSlot = sortedSlots.find(s => this.statusData.findIndex((sd: any) => sd.startTime24 === s.startTime24) === left);
          if (leftSlot) { group.unshift(leftSlot); left--; } else break;
        }
        while (right < this.statusData.length) {
          const rightSlot = sortedSlots.find(s => this.statusData.findIndex((sd: any) => sd.startTime24 === s.startTime24) === right);
          if (rightSlot) { group.push(rightSlot); right++; } else break;
        }
        return group;
      }
    }
    return [];
  }

  getContiguousGroups(courtName: string): any[][] {
    const courtSlots = this.getCourtSelectedSlots(courtName);
    if (courtSlots.length === 0) return [];
    const sortedSlots = [...courtSlots].sort((a, b) => a.startTime24.localeCompare(b.startTime24));
    const groups: any[][] = [];
    let currentGroup: any[] = [sortedSlots[0]];
    for (let i = 1; i < sortedSlots.length; i++) {
      const prevIndex = this.statusData.findIndex((s: any) => s.startTime24 === sortedSlots[i - 1].startTime24);
      const currIndex = this.statusData.findIndex((s: any) => s.startTime24 === sortedSlots[i].startTime24);
      if (currIndex === prevIndex + 1) {
        currentGroup.push(sortedSlots[i]);
      } else {
        groups.push(currentGroup);
        currentGroup = [sortedSlots[i]];
      }
    }
    groups.push(currentGroup);
    return groups;
  }

  getProspectiveGroupSize(slotData: any, courtName: string): number {
    const courtSlots = this.getCourtSelectedSlots(courtName);
    if (courtSlots.length === 0) return 0;
    const slotIndex = this.statusData.findIndex((s: any) => s.startTime24 === slotData.startTime24);
    const selectedIndices = new Set(
      courtSlots.map(s => this.statusData.findIndex((sd: any) => sd.startTime24 === s.startTime24))
    );
    let leftCount = 0;
    let left = slotIndex - 1;
    while (left >= 0 && selectedIndices.has(left)) {
      leftCount++;
      left--;
    }
    let rightCount = 0;
    let right = slotIndex + 1;
    while (right < this.statusData.length && selectedIndices.has(right)) {
      rightCount++;
      right++;
    }
    if (leftCount === 0 && rightCount === 0) {
      return 0;
    }
    return leftCount + 1 + rightCount;
  }

  addSlotToSelection(slotData: any, court: any, selectedSport: string) {
    const courtSlots = this.getCourtSelectedSlots(court.fieldName);
    const otherCourtsSlots = this.selectedSlots.filter(s => s.fieldName !== court.fieldName);
    
    if (courtSlots.length === 0 && otherCourtsSlots.length > 0) {
      const anchorTimes = this.getAnchorTimeSlots();
      let allAvailable = true;
      for (const time of anchorTimes) {
        const slotInfo = this.statusData.find((s: any) => s.startTime24 === time);
        const courtStatus = slotInfo?.courts?.find((c: any) => c.fieldName === court.fieldName);
        if (!courtStatus || courtStatus.status !== 'Available' || !this.isFutureTime(time)) {
          allAvailable = false;
          break;
        }
      }
      if (!allAvailable) {
        this.domeService.showWarning('Not all time slots are available on this court');
        return;
      }
      anchorTimes.forEach(time => {
        const slotInfo = this.statusData.find((s: any) => s.startTime24 === time);
        if (slotInfo) {
          this.selectedSlots.push({
            fieldName: court.fieldName,
            slotLabel: slotInfo.slot,
            displayRange: slotInfo.slotRangeDisplay,
            startTime24: slotInfo.startTime24,
            endTime24: slotInfo.endTime24,
            durationMinutes: slotInfo.durationMinutes || 30,
            selectedSport: selectedSport,
            isInitialPair: true
          });
        }
      });
      return;
    }
    
    const prospectiveSize = this.getProspectiveGroupSize(slotData, court.fieldName);
    if (prospectiveSize > 0) {
      if (prospectiveSize > MAX_SLOTS) {
        this.domeService.showWarning(`Maximum ${MAX_SLOTS * 30} minutes (3 hours) per booking`);
        return;
      }
      this.selectedSlots.push({
        fieldName: court.fieldName,
        slotLabel: slotData.slot,
        displayRange: slotData.slotRangeDisplay,
        startTime24: slotData.startTime24,
        endTime24: slotData.endTime24,
        durationMinutes: slotData.durationMinutes || 30,
        selectedSport: selectedSport,
        isInitialPair: false
      });
      return;
    }
    const nextSlot = this.findNextConsecutiveSlot(slotData, court.fieldName);
    if (!nextSlot) {
      this.domeService.showWarning('Minimum 1 hour booking required. The next consecutive slot is not available.');
      return;
    }
    this.selectedSlots.push({
      fieldName: court.fieldName,
      slotLabel: slotData.slot,
      displayRange: slotData.slotRangeDisplay,
      startTime24: slotData.startTime24,
      endTime24: slotData.endTime24,
      durationMinutes: slotData.durationMinutes || 30,
      selectedSport: selectedSport,
      isInitialPair: true
    });
    this.selectedSlots.push({
      fieldName: court.fieldName,
      slotLabel: nextSlot.slot,
      displayRange: nextSlot.slotRangeDisplay,
      startTime24: nextSlot.startTime24,
      endTime24: nextSlot.endTime24,
      durationMinutes: nextSlot.durationMinutes || 30,
      selectedSport: selectedSport,
      isInitialPair: true
    });
  }

  canSelectSlot(slotData: any, court: any) {
    if (!this.isFutureTime(slotData.startTime24) || court.status !== 'Available') {
      return false;
    }
    if (this.isSlotSelected(slotData, court)) {
      return true;
    }
    const courtSlots = this.getCourtSelectedSlots(court.fieldName);
    if (courtSlots.length > 0) {
      return this.isSlotAdjacentToExisting(slotData, court.fieldName) && 
             this.getProspectiveGroupSize(slotData, court.fieldName) <= MAX_SLOTS;
    }
    const otherCourtsSlots = this.selectedSlots.filter(s => s.fieldName !== court.fieldName);
    if (otherCourtsSlots.length > 0) {
      const anchorTimes = this.getAnchorTimeSlots();
      return anchorTimes.includes(slotData.startTime24);
    }
    return true;
  }

  getAnchorTimeSlots(): string[] {
    if (this.selectedSlots.length === 0) return [];
    const firstCourt = this.selectedSlots[0].fieldName;
    const firstCourtSlots = this.selectedSlots.filter(s => s.fieldName === firstCourt);
    return firstCourtSlots.map(s => s.startTime24);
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
    const slotToRemove = this.selectedSlots.find(
      slot => slot.fieldName === fieldName && slot.startTime24 === startTime24
    );
    if (!slotToRemove) {
      return;
    }
    const bookingGroup = this.getBookingGroupContainingSlot({ startTime24 }, fieldName);
    if (slotToRemove.isInitialPair || bookingGroup.length <= MIN_SLOTS) {
      const groupTimes = bookingGroup.map(s => s.startTime24);
      this.selectedSlots = this.selectedSlots.filter(slot =>
        !(slot.fieldName === fieldName && groupTimes.includes(slot.startTime24))
      );
    } else {
      const slotTimes = bookingGroup.map(s => s.startTime24).sort();
      const firstSlotTime = slotTimes[0];
      const lastSlotTime = slotTimes[slotTimes.length - 1];
      if (startTime24 === firstSlotTime || startTime24 === lastSlotTime) {
        this.selectedSlots = this.selectedSlots.filter(
          slot => !(slot.fieldName === fieldName && slot.startTime24 === startTime24)
        );
      } else {
        this.domeService.showWarning('You can only remove slots from the beginning or end of your booking');
      }
    }
  }

  bookSelectedSlots() {
    if (!this.selectedSlots.length) {
      return;
    }
    const courts = [...new Set(this.selectedSlots.map(slot => slot.fieldName))];
    for (const court of courts) {
      const groups = this.getContiguousGroups(court);
      for (const group of groups) {
        if (group.length < MIN_SLOTS) {
          this.domeService.showWarning(`Minimum ${MIN_SLOTS * 30} minutes (1 hour) booking required for ${court}`);
          return;
        }
        if (group.length > MAX_SLOTS) {
          this.domeService.showWarning(`Maximum ${MAX_SLOTS * 30} minutes (3 hours) per booking`);
          return;
        }
      }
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
        bookingType: bookingType
      }
    });
  }

  getPaymentStatus(booking: any): string {
    const bookingId = booking?.bookingId;
    if (bookingId) {
      const stored = localStorage.getItem(`payment_status_${bookingId}`);
      if (stored === 'Completed') {
        return 'Completed';
      }
    }
    const details = booking?.booking_details;
    if (details?.paymentStatus === 'Completed') {
      return 'Completed';
    }
    if (details?.isBookedByVendor === true) {
      return details?.paymentStatus || 'Pending';
    }
    return 'Completed';
  }

  markPaymentReceived(booking: any) {
    if (!booking?.bookingId) return;
    localStorage.setItem(`payment_status_${booking.bookingId}`, 'Completed');
    booking.booking_details.paymentStatus = 'Completed';
    this.domeService.showSuccess('Payment status updated');
  }

  exportMonthlyBookings() {
    const date = new Date(this.bookingsDate);
    const month = date.getMonth() + 1;
    const year = date.getFullYear();
    
    const monthlyBookings = this.bookings?.filter((booking: any) => {
      const bookingDate = new Date(booking?.booking_details?.startTime);
      return bookingDate.getMonth() + 1 === month && 
             bookingDate.getFullYear() === year &&
             booking?.booking_details?.gameName === this.game_name;
    }) || [];
    
    if (monthlyBookings.length === 0) {
      this.domeService.showError('No bookings found for this month');
      return;
    }
    
    this.bookingExportService.exportBookingsToExcel(monthlyBookings, month, year, this.allcourts);
    this.domeService.showSuccess('Bookings exported to Excel');
  }
}
