import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DomeServiceService } from '../shared/service/dome-service.service';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmationPopoverComponent } from '../shared/confirmation-popover/confirmation-popover.component';
import { NgxUiLoaderService } from 'ngx-ui-loader';

@Component({
  selector: 'app-game-slot-details',
  templateUrl: './game-slot-details.component.html',
  styleUrls: ['./game-slot-details.component.scss']
})
export class GameSlotDetailsComponent {
  startDate = new Date();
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
  views = ['Grid', 'Court'];
  bookingTypes = ['Create New', 'Update']
  gameSelectedBookingView = 'Grid';
  selectedBookingType = 'Create New';
  bookings: any[] = [];
  filteredBookings: any[] = [];
  venueId: any = '';
  allcourts: any = [];
  gameDetails: any = [];

  constructor(private domeService: DomeServiceService, private ngxLoader: NgxUiLoaderService, private dialog: MatDialog, private route: ActivatedRoute, private router: Router) {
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
    this.domeService.getBookingDetails(venueId, this.bookingsDate, this.game_name).subscribe((details) => {
      this.courts = details?.fieldData;
      this.todayBookings = this.courts.reduce((sum, court) => sum + court.fieldTimings?.Booked.length, 0);
      this.statusData = this.getSlotsWithCourtsStatus(this.courts);
    });
    this.ngxLoader.stop();
  }

  get activePosition() {
    return this.views.indexOf(this.gameSelectedBookingView) * (100 / this.views.length);
  }

  gameSessionBookingView(view: string) {
    this.gameSelectedBookingView = view;
    if (view === 'Court') {
      this.router.navigate(['/vision-badminton/slotbooking'], {
        state: { game_name: this.game_name, type: 'new' }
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
      const slotStart = new Date(`${this.bookingsDate}T${startDate}`);
      const slotEnd = new Date(`${this.bookingsDate}T${endDate}`);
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
        slot: this.convertTo12h(startDate),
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

  isFutureTime(time12h: string): boolean {
    const currentDate = new Date();
    const givenDate = new Date(this.bookingsDate + 'T00:00:00');
    const slotTime = new Date(
      `${givenDate.getFullYear()}-${givenDate.getMonth() + 1}-${givenDate.getDate()} ${time12h}`
    );
    return slotTime > currentDate;
  }
}
