import { CommonModule, formatDate } from '@angular/common';
import { Component } from '@angular/core';
import { FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DomeServiceService } from '../shared/service/dome-service.service';
import { from } from 'rxjs';
import { concatMap, toArray } from 'rxjs/operators';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmationPopoverComponent } from '../shared/confirmation-popover/confirmation-popover.component';
import { NgxUiLoaderService } from 'ngx-ui-loader';

@Component({
  selector: 'app-booking-details',
  templateUrl: './booking-details.component.html',
  styleUrls: ['./booking-details.component.scss'],
  imports: [CommonModule, ReactiveFormsModule],
  standalone: true
})
export class BookingDetailsComponent {
  slotBookingFormData: any;
  steps: any = [
    { stage: 1, status: 'Select Time' },
    { stage: 2, status: 'Booking Details' }];
  cardElement: any;
  cardErrors: string | null = null;
  clientSecret: string | undefined;
  detailsSummary: any = {
    court: '', dateTime: '', duration: '', sport: ''
  }

  userDetailsForm = new FormGroup({
    fullName: new FormControl('', Validators.required),
    email: new FormControl('', [Validators.required, Validators.email]),
    phoneNumber: new FormControl('', [
      // Validators.required,
      // Validators.pattern(
      //   /^(\+1\s?)?(\()?(\d{3})(\))?[-.\s]?(\d{3})[-.\s]?(\d{4})$/
      // )
    ]),
    userId: new FormControl(''),
    discountCode: new FormControl('')
  });
  startTime: any;
  endTime: any;
  completeVenueDetails: any;
  dayType: any;
  gameDetails: any;
  gameHalfHourRanges: any;
  courtCost: any;
  serviceCharge: any;
  tax: any;
  subTotal: any;
  total: any;
  price: any = 1;
  state: any;
  peakHoursDuration: any;
  nonPeakHoursDuration: any;
  nonPeakPricePerHour: any;
  peakPricePerHour: any;

  constructor(private router: Router, private dialog: MatDialog, private domeService: DomeServiceService,
    private ngxLoader: NgxUiLoaderService) {
    const navigation = this.router.getCurrentNavigation();
    this.state = navigation?.extras.state as any;
    this.slotBookingFormData = this.state?.slotBookingForm;
    this.detailsSummary.court = (this.slotBookingFormData?.courtValue)?.toString();
    this.detailsSummary.duration = `${this.slotBookingFormData?.durationValue} Mins`;
    this.detailsSummary.sport = this.slotBookingFormData?.gameName;
    this.detailsSummary.dateTime = this.dateFormat(this.state?.dateTimeRange);
    this.dayType = this.state?.dayType;
  }

  ngOnInit() {
    this.ngxLoader.start();
    this.domeService.completeVenueDetails$.subscribe((details: any) => {
      this.completeVenueDetails = details;
    });
    this.domeService.gameDetails$.subscribe((details: any) => {
      this.gameDetails = details;
    });
    this.courtCost = this.getCourtCost() * this.slotBookingFormData?.courtValue.length;
    this.serviceCharge = this.courtCost / 100;
    this.subTotal = this.courtCost + this.serviceCharge;
    this.tax = this.subTotal * 13 / 100;
    this.total = this.subTotal + this.tax;
    this.ngxLoader.stop();
  }

  getCourtCost() {
    let peakSlotStartTime: any, PeakSlotEndTime: any, TotalPeakHalfHours: any, generatePeakHalfHourRanges: any, peakHalfHours: any, courtCost: any;
    this.gameHalfHourRanges = this.generateGameHalfHourlyRanges(this.slotBookingFormData?.slotTime, this.slotBookingFormData?.durationValue);
    if (this.dayType === 'weekday') {
      peakSlotStartTime = (this.gameDetails.timing.weekdayPeakHoursStartTime).slice(-8);
      // PeakSlotEndTime = (this.gameDetails.timing.weekdayPeakHoursEndTime).slice(-8);
      TotalPeakHalfHours = this.calculateHours(this.gameDetails.timing.weekdayPeakHoursStartTime, this.gameDetails.timing.weekdayPeakHoursEndTime);
      generatePeakHalfHourRanges = this.generateGameHalfHourlyRanges(peakSlotStartTime, TotalPeakHalfHours * 30);
      peakHalfHours = this.timeSlotMatches(this.gameHalfHourRanges, generatePeakHalfHourRanges);
      this.peakHoursDuration = (peakHalfHours / 2.0).toFixed(1);
      this.nonPeakHoursDuration = ((this.gameHalfHourRanges.length - peakHalfHours) / 2.0).toFixed(1);
      this.nonPeakPricePerHour = (this.gameDetails.weekdayPeakHoursHourlyRate).toFixed(2);
      this.peakPricePerHour = (this.gameDetails.weekdayHourlyRate).toFixed(2);
      courtCost = ((peakHalfHours * this.gameDetails.weekdayPeakHoursHourlyRate +
        (this.gameHalfHourRanges.length - peakHalfHours) * this.gameDetails.weekdayHourlyRate) / 2) * this.price;
    }
    else {
      peakSlotStartTime = (this.gameDetails.timing.weekendPeakHoursStartTime).slice(-8);
      // PeakSlotEndTime = (this.gameDetails.timing.weekendPeakHoursEndTime).slice(-8);
      TotalPeakHalfHours = this.calculateHours(this.gameDetails.timing.weekendPeakHoursStartTime, this.gameDetails.timing.weekendPeakHoursEndTime);
      generatePeakHalfHourRanges = this.generateGameHalfHourlyRanges(peakSlotStartTime, TotalPeakHalfHours * 30);
      peakHalfHours = this.timeSlotMatches(this.gameHalfHourRanges, generatePeakHalfHourRanges);
      this.peakHoursDuration = (peakHalfHours / 2.0).toFixed(1);
      this.nonPeakHoursDuration = ((this.gameHalfHourRanges.length - peakHalfHours) / 2.0).toFixed(1);
      this.nonPeakPricePerHour = (this.gameDetails.weekendPeakHoursHourlyRate).toFixed(2);
      this.peakPricePerHour = (this.gameDetails.weekendHourlyRate).toFixed(2);
      courtCost = (((peakHalfHours * this.gameDetails.weekendPeakHoursHourlyRate) +
        ((this.gameHalfHourRanges.length - peakHalfHours) * this.gameDetails.weekendHourlyRate)) / 2) * this.price;
    }
    return courtCost;
  }

  calculateHours(startDateTime: any, endDateTime: any): any {
    const start = new Date(startDateTime).getTime();
    const end = new Date(endDateTime).getTime();
    const hour = 30 * 60 * 1000;
    return Math.floor((end - start) / hour);
  }

  generateGameHalfHourlyRanges(startTime: any, totalMinutes: any): string[] {
    const [startHour, startMinute, startSecond] = startTime.split(':').map(Number);
    const ranges: string[] = [];
    const totalHalfHours = Math.ceil(totalMinutes / 30);
    for (let i = 0; i < totalHalfHours; i++) {
      const start = new Date();
      start.setHours(startHour, startMinute + i * 30, startSecond, 0);
      const end = new Date(start);
      end.setMinutes(start.getMinutes() + 30);
      const format = (date: Date) => date.toTimeString().split(' ')[0];
      ranges.push(`${format(start)}-${format(end)}`);
      this.endTime = format(end);
    }
    return ranges;
  }

  gameEndTime(time: string, duration: number): string {
    const [hours, minutes, seconds] = time.split(':').map(Number);
    const date = new Date(2000, 0, 1, hours, minutes, seconds);
    date.setMinutes(date.getMinutes() + duration);
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    const ss = String(date.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

  timeSlotMatches(durationSlots: any, givenTimeSlots: any): any {
    const timeSlotSet = new Set(givenTimeSlots);
    return durationSlots.filter((item: any) => timeSlotSet.has(item)).length;
  }

  dateFormat(dateRange: any) {
    const startTime = new Date(dateRange.substring(0, 19).trim()).getTime();
    const endTime = new Date(dateRange.substring(20).trim()).getTime();
    const startFormatted = formatDate(startTime, 'EEEE, MMMM d, y - h:mm a', 'en-US');
    const endFormatted = formatDate(endTime, 'h:mm a', 'en-US');
    return (`${startFormatted} to ${endFormatted}`);
  }

  onSubmit() {
    this.ngxLoader.start();
    let bookingIds: any = [];
    if (this.userDetailsForm.valid) {
      const createBookingPayloads = Array.from({ length: this.slotBookingFormData?.courtValue.length }, (_, i) => (
        {
          "_id": this.generateBookingId(),
          "venue": this.completeVenueDetails?.venueId,
          "owner_id": "68cad6b20a06da55dfb88af5",
          "bookingStatus": "Booked",
          "fieldName": this.slotBookingFormData?.courtValue[i],
          "gameName": this.gameDetails.name,
          "price": parseFloat((this.courtCost / this.slotBookingFormData?.courtValue.length).toFixed(2)),
          "pricePerHour": 1.0,
          "totalPrice": parseFloat((this.total / this.slotBookingFormData?.courtValue.length).toFixed(2)),
          "convenienceFeePercentage": 1.0,
          "taxPercentage": 13.0,
          "convenienceFee": parseFloat((this.serviceCharge / this.slotBookingFormData?.courtValue.length).toFixed(2)),
          "tax": parseFloat((this.tax / this.slotBookingFormData?.courtValue.length).toFixed(2)),
          "priceAfterAddingConvenienceFee": parseFloat((this.subTotal / this.slotBookingFormData?.courtValue.length).toFixed(2)),
          "discountPercentage": 0.0,
          "discount": 0.0,
          "priceAfterDeductingDiscount": parseFloat((this.total / this.slotBookingFormData?.courtValue.length).toFixed(2)),
          "duration": parseFloat(((this.slotBookingFormData?.durationValue) / 60.0).toFixed(1)),
          "startTime": `${this.slotBookingFormData?.slotDateValue}T${this.slotBookingFormData?.slotTime}`,
          "endTime": `${this.slotBookingFormData?.slotDateValue}T${this.gameEndTime(this.slotBookingFormData?.slotTime, this.slotBookingFormData?.durationValue)}`,
          "bookingDate": this.formatLocalDateTime(new Date()),
          "currency": "cad",
          "paymentIntentStatus": "",
          "cartId": "62ae2f50-8e30-4ddb-b3e8-1b26aecba9ff",
          "peoplePerGame": this.gameDetails.peoplePerGame,
          "isHosted": false,
          "numberOfPlayersRequiredForHosting": 0,
          "isBookedByVendor": true,
          "costShared": true,
          "bringYourOwnEquipment": true,
          "playerCompetancyLevel": "Beginner",
          "player": null,
          "customerName": this.userDetailsForm.get('fullName')?.value,
          "customerEmail": this.userDetailsForm.get('email')?.value,
          "customerPhone": this.userDetailsForm.get('phoneNumber')?.value,
          "source": "web",
          "notes": null,
          "isFirstBookingCouponApplied": false,
          "nonPeakHoursDuration": parseFloat(this.nonPeakHoursDuration),
          "peakHoursDuration": parseFloat(this.peakHoursDuration),
          "totalDuration": parseFloat(((this.slotBookingFormData?.durationValue) / 60.0).toFixed(1)),
          "nonPeakPricePerHour": parseFloat(this.nonPeakPricePerHour),
          "peakPricePerHour": parseFloat(this.peakPricePerHour),
          "environment": "production"
        }
      ));

      from(createBookingPayloads).pipe(
        concatMap((createBookingData: any) => this.domeService.createBooking(createBookingData)),
        toArray()
      ).subscribe({
        next: (responses: any) => {
          bookingIds = responses.map((booking: any) => booking.bookingId);
          console.log('Booking Created Successfully');
          this.router.navigate(['/paymentSuccess']);
        },
        error: (err) => {
          console.error('Error:', err)
        }
      });
    }
    else {
      console.log('Form is invalid');
    }
    this.ngxLoader.stop();
  }

  formatLocalDateTime(date: Date): string {
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
      `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  }

  isSubmitDisabled(): any {
    return ((this.userDetailsForm.get('fullName')?.touched && this.userDetailsForm.get('fullName')?.invalid) || !(this.userDetailsForm.controls['fullName'].value !== '')) ||
      ((this.userDetailsForm.get('email')?.errors?.['required']) || (this.userDetailsForm.get('email')?.errors?.['email']))
      // || (this.userDetailsForm.get('phoneNumber')?.errors?.['required'] || this.userDetailsForm.get('phoneNumber')?.errors?.['pattern'])
      ;
  }

  isApplyDisabled(): boolean {
    return (this.userDetailsForm.controls['discountCode'].value !== '');
  }

  backToChangeSlot() {
    const dialogRef = this.dialog.open(ConfirmationPopoverComponent, {
      autoFocus: false,
      width: '390px',
      disableClose: true,
      panelClass: 'confirmation-popover-container',
      data: { type: 'create' }
    });
    document.querySelector('.dome-container')?.classList.add('blur');
    dialogRef.afterClosed().subscribe(result => {
      document.querySelector('.dome-container')?.classList.remove('blur');
      if (result) {
        if (result.type === 'create') {
          if (this.state.bookingType === 'multi') {
            this.router.navigate(['/vision-badminton/slotbooking'], {
              state: { game_name: this.detailsSummary.sport, type: 'new' }
            });
          } else {
            this.router.navigate(['/vision-badminton/dashboard'], {
              queryParams: { name: this.detailsSummary.sport }
            });
          }
        }
      }
    });
  }

  generateBookingId(): string {
    const bytes = new Uint8Array(12);
    window.crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }

  completeUpdate() {
    this.ngxLoader.start();
    this.domeService.updateBooking(this.state.bookingId, this.detailsSummary.court).subscribe({
      next: (res: any) => {
        console.log(res.message)
        this.domeService.showSuccess(res.message);
        this.ngxLoader.stop();
        this.router.navigate(['/vision-badminton/dashboard'], {
          queryParams: { name: this.detailsSummary.sport }
        });
      },
      error: (err: any) => {
        console.error('Error:', err.error);
        this.domeService.showError(err.error);
        this.ngxLoader.stop();
      }
    });
  }
}
