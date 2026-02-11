import { CommonModule, formatDate } from '@angular/common';
import { Component } from '@angular/core';
import { FormGroup, FormControl, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { DomeServiceService } from '../shared/service/dome-service.service';
import { RepeatConfig } from '../repeat-booking/repeat-booking.component';
import { from } from 'rxjs';
import { concatMap, toArray } from 'rxjs/operators';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmationPopoverComponent } from '../shared/confirmation-popover/confirmation-popover.component';
import { NgxUiLoaderService } from 'ngx-ui-loader';
import { RepeatBookingComponent } from '../repeat-booking/repeat-booking.component';

interface CartSlotSelection {
  fieldName: string;
  startTime: string;
  durationMinutes: number;
  displayRange: string;
  selectedSport?: string;
}

interface SlotPricingInfo {
  courtCost: number;
  peakHoursDuration: number;
  nonPeakHoursDuration: number;
  peakPricePerHour: number;
  nonPeakPricePerHour: number;
}

@Component({
  selector: 'app-booking-details',
  templateUrl: './booking-details.component.html',
  styleUrls: ['./booking-details.component.scss'],
  imports: [CommonModule, ReactiveFormsModule, RepeatBookingComponent],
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
    court: '', dateTime: '', duration: '', sport: '', date: ''
  }

  userDetailsForm = new FormGroup({
    fullName: new FormControl('', Validators.required),
    email: new FormControl('', [Validators.required, Validators.email,
    Validators.pattern(/^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/)
    ]),
    phoneNumber: new FormControl('', [
      Validators.required,
      Validators.pattern(
        /^(\+1\s?)?(\()?(\d{3})(\))?[-.\s]?(\d{3})[-.\s]?(\d{4})$/
      )
    ]),
    userId: new FormControl(''),
    discountCode: new FormControl('')
  });
  completeVenueDetails: any;
  dayType: any;
  gameDetails: any;
  allGameDetails: any[] = [];
  courtCost: any;
  serviceCharge: any;
  // tax: any;
  subTotal: any;
  total: any;
  price: any = 1;
  state: any;
  cartSlots: CartSlotSelection[] = [];
  cartSlotPricing: SlotPricingInfo[] = [];
  repeatConfig: RepeatConfig | null = null;

  constructor(private router: Router, private dialog: MatDialog, private domeService: DomeServiceService,
    private ngxLoader: NgxUiLoaderService) {
    const navigation = this.router.getCurrentNavigation();
    this.state = navigation?.extras.state as any;
    this.slotBookingFormData = this.state?.slotBookingForm;
    this.initializeCartSelections();
    this.dayType = this.state?.dayType;
  }

  initializeCartSelections() {
    this.cartSlots = this.buildCartSlots();
    
    if (this.state?.bookingType === 'update' && this.state?.originalSport) {
      this.detailsSummary.sport = this.state.originalSport;
    } else {
      const sports = [...new Set(this.cartSlots.map(slot => slot.selectedSport || this.slotBookingFormData?.gameName))].filter(s => s);
      this.detailsSummary.sport = sports.length > 0 ? sports.join(', ') : (this.slotBookingFormData?.gameName || 'Badminton');
    }
    
    this.detailsSummary.date = this.formatBookingDate();
    
    if (this.state?.bookingType === 'update') {
      const duration = this.slotBookingFormData?.durationValue;
      this.detailsSummary.court = this.slotBookingFormData?.courtValue;
      this.detailsSummary.duration = `${duration} Mins`;
      
      const dateTimeRange = this.state?.dateTimeRange;
      if (dateTimeRange && typeof dateTimeRange === 'string') {
        const match = dateTimeRange.match(/^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})-(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2})$/);
        if (match) {
          const startDate = new Date(match[1]);
          const endDate = new Date(match[2]);
          if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
            const startTimeDisplay = startDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
            const endTimeDisplay = endDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true });
            this.detailsSummary.dateTime = `${startTimeDisplay} - ${endTimeDisplay}`;
          }
        }
      }
      return;
    }
    
    if (this.cartSlots.length === 1) {
      const slot = this.cartSlots[0];
      this.detailsSummary.court = slot.fieldName;
      this.detailsSummary.duration = `${slot.durationMinutes} Mins`;
      this.detailsSummary.dateTime = slot.displayRange;
    } else if (this.cartSlots.length > 1) {
      const uniqueCourts = [...new Set(this.cartSlots.map(slot => slot.fieldName))];
      this.detailsSummary.court = uniqueCourts.join(', ');
      if (uniqueCourts.length === 1) {
        const sortedSlots = [...this.cartSlots].sort((a, b) => a.startTime.localeCompare(b.startTime));
        const firstSlot = sortedSlots[0];
        const lastSlot = sortedSlots[sortedSlots.length - 1];
        const totalDuration = this.cartSlots.reduce((sum, slot) => sum + slot.durationMinutes, 0);
        const startTimeDisplay = this.formatTo12Hour(firstSlot.startTime);
        const endTime = this.gameEndTime(lastSlot.startTime, lastSlot.durationMinutes);
        const endTimeDisplay = this.formatTo12Hour(endTime);
        this.detailsSummary.dateTime = `${startTimeDisplay} - ${endTimeDisplay}`;
        this.detailsSummary.duration = `${totalDuration} Mins`;
      } else {
        const slotsByCourt: { [key: string]: any[] } = {};
        this.cartSlots.forEach(slot => {
          if (!slotsByCourt[slot.fieldName]) slotsByCourt[slot.fieldName] = [];
          slotsByCourt[slot.fieldName].push(slot);
        });
        const courtDurations = Object.values(slotsByCourt).map(slots => 
          slots.reduce((sum, slot) => sum + slot.durationMinutes, 0)
        );
        const allSameDuration = courtDurations.every(d => d === courtDurations[0]);
        const courtStartTimes = Object.values(slotsByCourt).map(slots => {
          const sorted = [...slots].sort((a, b) => a.startTime.localeCompare(b.startTime));
          return sorted[0].startTime;
        });
        const allSameStartTime = courtStartTimes.every(t => t === courtStartTimes[0]);
        if (allSameDuration && allSameStartTime) {
          const firstCourtSlots = Object.values(slotsByCourt)[0];
          const sortedSlots = [...firstCourtSlots].sort((a, b) => a.startTime.localeCompare(b.startTime));
          const firstSlot = sortedSlots[0];
          const lastSlot = sortedSlots[sortedSlots.length - 1];
          const totalDuration = courtDurations[0];
          const startTimeDisplay = this.formatTo12Hour(firstSlot.startTime);
          const endTime = this.gameEndTime(lastSlot.startTime, lastSlot.durationMinutes);
          const endTimeDisplay = this.formatTo12Hour(endTime);
          this.detailsSummary.dateTime = `${startTimeDisplay} - ${endTimeDisplay}`;
          this.detailsSummary.duration = `${totalDuration} Mins`;
        } else {
          this.detailsSummary.duration = 'Multiple durations';
          this.detailsSummary.dateTime = 'Multiple time slots';
        }
      }
    } else {
      this.detailsSummary.court = (this.slotBookingFormData?.courtValue)?.toString();
      this.detailsSummary.duration = `${this.slotBookingFormData?.durationValue} Mins`;
      this.detailsSummary.dateTime = this.dateFormat(this.state?.dateTimeRange);
    }
  }

  buildCartSlots(): CartSlotSelection[] {
    const slotsFromPayload = this.slotBookingFormData?.selectedSlots;
    if (Array.isArray(slotsFromPayload) && slotsFromPayload.length) {
      const rangeOverrides = Array.isArray(this.state?.dateTimeRanges) ? this.state?.dateTimeRanges : [];
      return slotsFromPayload.map((slot: any, index: number) => {
        const startTime = slot.startTime24 || slot.slotTime || this.slotBookingFormData?.slotTime;
        const duration = slot.durationMinutes || this.slotBookingFormData?.durationValue || 30;
        return {
          fieldName: slot.fieldName,
          startTime,
          durationMinutes: duration,
          displayRange: slot.displayRange ||
            (rangeOverrides[index] ? this.dateFormat(rangeOverrides[index]) : this.buildSlotDisplay(startTime, duration)),
          selectedSport: slot.selectedSport || this.slotBookingFormData?.gameName
        };
      });
    }
    if (Array.isArray(this.slotBookingFormData?.courtValue) && this.slotBookingFormData?.slotTime) {
      const defaultDisplay = this.state?.dateTimeRange
        ? this.dateFormat(this.state?.dateTimeRange)
        : this.buildSlotDisplay(this.slotBookingFormData?.slotTime, this.slotBookingFormData?.durationValue);
      return this.slotBookingFormData?.courtValue.map((fieldName: string) => ({
        fieldName,
        startTime: this.slotBookingFormData?.slotTime,
        durationMinutes: this.slotBookingFormData?.durationValue,
        displayRange: defaultDisplay,
        selectedSport: this.slotBookingFormData?.gameName
      }));
    }
    return [];
  }

  consolidateSlotsByCourt(): CartSlotSelection[] {
    if (!this.cartSlots.length) return [];

    const slotsByCourt: { [key: string]: CartSlotSelection[] } = {};
    this.cartSlots.forEach(slot => {
      if (!slotsByCourt[slot.fieldName]) {
        slotsByCourt[slot.fieldName] = [];
      }
      slotsByCourt[slot.fieldName].push(slot);
    });

    const consolidatedSlots: CartSlotSelection[] = [];

    Object.keys(slotsByCourt).forEach(courtName => {
      const courtSlots = slotsByCourt[courtName];
      courtSlots.sort((a, b) => a.startTime.localeCompare(b.startTime));

      const bookingGroups: CartSlotSelection[][] = [];
      let currentGroup: CartSlotSelection[] = [];

      courtSlots.forEach((slot, index) => {
        if (index === 0) {
          currentGroup.push(slot);
        } else {
          const prevSlot = currentGroup[currentGroup.length - 1];
          const prevEndTime = this.addMinutesToTime(prevSlot.startTime, prevSlot.durationMinutes);
          
          if (prevEndTime === slot.startTime && 
              (prevSlot.selectedSport || '') === (slot.selectedSport || '')) {
            currentGroup.push(slot);
          } else {
            bookingGroups.push([...currentGroup]);
            currentGroup = [slot];
          }
        }
      });
      
      if (currentGroup.length > 0) {
        bookingGroups.push(currentGroup);
      }

      bookingGroups.forEach(group => {
        const firstSlot = group[0];
        const totalDuration = group.reduce((sum, s) => sum + s.durationMinutes, 0);
        const endTime = this.addMinutesToTime(firstSlot.startTime, totalDuration);
        
        consolidatedSlots.push({
          fieldName: firstSlot.fieldName,
          startTime: firstSlot.startTime,
          durationMinutes: totalDuration,
          displayRange: this.buildSlotDisplay(firstSlot.startTime, totalDuration),
          selectedSport: firstSlot.selectedSport
        });
      });
    });

    return consolidatedSlots;
  }

  addMinutesToTime(time: string, minutes: number): string {
    const [hours, mins, secs] = time.split(':').map(Number);
    const date = new Date(2000, 0, 1, hours, mins, secs || 0);
    date.setMinutes(date.getMinutes() + minutes);
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    const ss = String(date.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

  buildSlotDisplay(startTime: string, duration: number): string {
    if (!startTime || !duration) {
      return '';
    }
    const slotDate = this.slotBookingFormData?.slotDateValue;
    const range = this.generatingDateTimeRange(slotDate, startTime, duration);
    return this.dateFormat(range);
  }

  ngOnInit() {
    this.ngxLoader.start();
    this.domeService.completeVenueDetails$.subscribe((details: any) => {
      this.completeVenueDetails = details;
      if (details?.venueDetails?.availableGames) {
        this.allGameDetails = details.venueDetails.availableGames;
      }
    });
    this.domeService.gameDetails$.subscribe((details: any) => {
      this.gameDetails = details;
      this.recalculateCartTotals();
    });
    this.ngxLoader.stop();
  }

  getGameDetailsBySport(sportName: string): any {
    if (this.allGameDetails.length > 0) {
      const sportDetails = this.allGameDetails.find((game: any) => game.name === sportName);
      if (sportDetails) {
        return sportDetails;
      }
    }
    return this.gameDetails;
  }

  recalculateCartTotals() {
    if (!this.gameDetails || !this.cartSlots.length) {
      return;
    }
    this.cartSlotPricing = this.cartSlots.map(slot => {
      const sportDetails = this.getGameDetailsBySport(slot.selectedSport || this.slotBookingFormData?.gameName);
      return this.calculateSlotPricing(slot.startTime, slot.durationMinutes, sportDetails);
    });
    this.courtCost = this.cartSlotPricing.reduce((sum, pricing) => sum + pricing.courtCost, 0);
    this.serviceCharge = this.courtCost / 100;
    this.subTotal = this.courtCost + this.serviceCharge;
    // this.tax = this.subTotal * 13 / 100;
    // this.total = this.subTotal + this.tax;
    this.total = this.subTotal;
  }

  calculateSlotPricing(slotTime: string, duration: number, sportGameDetails?: any): SlotPricingInfo {
    const gameDetailsToUse = sportGameDetails || this.gameDetails;
    let peakSlotStartTime: any, totalPeakHalfHours: any, generatePeakHalfHourRanges: any, peakHalfHours: any, courtCost: any;
    const slotRanges = this.generateGameHalfHourlyRanges(slotTime, duration);
    if (this.dayType === 'weekday') {
      peakSlotStartTime = (gameDetailsToUse.timing.weekdayPeakHoursStartTime).slice(-8);
      totalPeakHalfHours = this.calculateHours(gameDetailsToUse.timing.weekdayPeakHoursStartTime, gameDetailsToUse.timing.weekdayPeakHoursEndTime);
      generatePeakHalfHourRanges = this.generateGameHalfHourlyRanges(peakSlotStartTime, totalPeakHalfHours * 30);
      peakHalfHours = this.timeSlotMatches(slotRanges, generatePeakHalfHourRanges);
      courtCost = ((peakHalfHours * gameDetailsToUse.weekdayPeakHoursHourlyRate +
        (slotRanges.length - peakHalfHours) * gameDetailsToUse.weekdayHourlyRate) / 2) * this.price;
      return {
        courtCost,
        peakHoursDuration: peakHalfHours / 2.0,
        nonPeakHoursDuration: (slotRanges.length - peakHalfHours) / 2.0,
        nonPeakPricePerHour: parseFloat((gameDetailsToUse.weekdayPeakHoursHourlyRate).toFixed(2)),
        peakPricePerHour: parseFloat((gameDetailsToUse.weekdayHourlyRate).toFixed(2))
      };
    } else {
      peakSlotStartTime = (gameDetailsToUse.timing.weekendPeakHoursStartTime).slice(-8);
      totalPeakHalfHours = this.calculateHours(gameDetailsToUse.timing.weekendPeakHoursStartTime, gameDetailsToUse.timing.weekendPeakHoursEndTime);
      generatePeakHalfHourRanges = this.generateGameHalfHourlyRanges(peakSlotStartTime, totalPeakHalfHours * 30);
      peakHalfHours = this.timeSlotMatches(slotRanges, generatePeakHalfHourRanges);
      courtCost = (((peakHalfHours * gameDetailsToUse.weekendPeakHoursHourlyRate) +
        ((slotRanges.length - peakHalfHours) * gameDetailsToUse.weekendHourlyRate)) / 2) * this.price;
      return {
        courtCost,
        peakHoursDuration: peakHalfHours / 2.0,
        nonPeakHoursDuration: (slotRanges.length - peakHalfHours) / 2.0,
        nonPeakPricePerHour: parseFloat((gameDetailsToUse.weekendPeakHoursHourlyRate).toFixed(2)),
        peakPricePerHour: parseFloat((gameDetailsToUse.weekendHourlyRate).toFixed(2))
      };
    }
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
    }
    return ranges;
  }

  generatingDateTimeRange(date: any, startTime: any, duration: any): string {
    if (!date || !startTime || !duration) {
      return '';
    }
    const [hours, minutes, seconds] = startTime.split(':').map(Number);
    const start = new Date(date + 'T00:00:00');
    start.setHours(hours, minutes, seconds || 0, 0);
    const end = new Date(start.getTime() + duration * 60 * 1000);
    const toIsoTime = (d: Date) =>
      `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}` +
      `-${d.getDate().toString().padStart(2, '0')}T` +
      `${d.getHours().toString().padStart(2, '0')}:` +
      `${d.getMinutes().toString().padStart(2, '0')}:` +
      `${d.getSeconds().toString().padStart(2, '0')}`;
    return `${toIsoTime(start)}-${toIsoTime(end)}`;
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
      const consolidatedSlots = this.consolidateSlotsByCourt();
      
      const createBookingPayloads = this.buildBookingPayloads(consolidatedSlots);

      from(createBookingPayloads).pipe(
        concatMap((createBookingData: any) => this.domeService.createBooking(createBookingData)),
        toArray()
      ).subscribe({
        next: (responses: any) => {
          bookingIds = responses.map((booking: any) => booking.bookingId);
          console.log('Booking Created Successfully');
          const bookingSummary = this.buildBookingSummary();
          this.router.navigate(['/vision-badminton/paymentSuccess'], {
            state: { bookingSummary }
          });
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

  buildBookingPayloads(consolidatedSlots: CartSlotSelection[]): any[] {
    const payloads: any[] = [];
    
    const occurrenceDates = this.isRepeatBooking() && this.repeatConfig?.occurrences 
      ? this.repeatConfig.occurrences 
      : [this.slotBookingFormData?.slotDateValue];

    for (const occurrenceDate of occurrenceDates) {
      const dayType = this.getDayTypeForDate(occurrenceDate);
      
      for (const slot of consolidatedSlots) {
        const slotSport = slot.selectedSport || this.slotBookingFormData?.gameName;
        const sportGameDetails = this.getGameDetailsBySport(slotSport);
        const pricing = this.calculateSlotPricingForDay(slot.startTime, slot.durationMinutes, dayType, sportGameDetails);
        const slotCost = pricing.courtCost;
        const slotConvenienceFee = slotCost / 100;
        const slotSubtotal = slotCost + slotConvenienceFee;
        const slotTax = 0;
        const slotTotal = slotSubtotal;

        payloads.push({
          "_id": this.generateBookingId(),
          "venue": this.completeVenueDetails?.venueId,
          "owner_id": "6984b70859805829332419ba",
          "bookingStatus": "Booked",
          "fieldName": slot.fieldName,
          "gameName": slotSport,
          "price": parseFloat(slotCost.toFixed(2)),
          "pricePerHour": 1.0,
          "totalPrice": parseFloat(slotTotal.toFixed(2)),
          "convenienceFeePercentage": 1.0,
          "taxPercentage": 13.0,
          "convenienceFee": parseFloat(slotConvenienceFee.toFixed(2)),
          "tax": parseFloat(slotTax.toFixed(2)),
          "priceAfterAddingConvenienceFee": parseFloat(slotSubtotal.toFixed(2)),
          "discountPercentage": 0.0,
          "discount": 0.0,
          "priceAfterDeductingDiscount": parseFloat(slotTotal.toFixed(2)),
          "duration": parseFloat((slot.durationMinutes / 60.0).toFixed(1)),
          "startTime": `${occurrenceDate}T${slot.startTime}`,
          "endTime": `${occurrenceDate}T${this.gameEndTime(slot.startTime, slot.durationMinutes)}`,
          "bookingDate": this.formatLocalDateTime(new Date()),
          "currency": "cad",
          "paymentIntentId": "",
          "paymentIntentStatus": "",
          "paymentIntentUpdated": this.formatLocalDateTime(new Date()),
          "cartId": "62ae2f50-8e30-4ddb-b3e8-1b26aecba9ff",
          "peoplePerGame": sportGameDetails.peoplePerGame,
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
          "notes": "",
          "isFirstBookingCouponApplied": false,
          "nonPeakHoursDuration": parseFloat(pricing.nonPeakHoursDuration.toFixed(1)),
          "peakHoursDuration": parseFloat(pricing.peakHoursDuration.toFixed(1)),
          "totalDuration": parseFloat((slot.durationMinutes / 60.0).toFixed(1)),
          "nonPeakPricePerHour": parseFloat(pricing.nonPeakPricePerHour.toFixed(2)),
          "peakPricePerHour": parseFloat(pricing.peakPricePerHour.toFixed(2)),
          "environment": "production",
          "repeatBookingGroup": this.isRepeatBooking() ? this.generateRepeatGroupId() : null
        });
      }
    }

    return payloads;
  }

  getDayTypeForDate(dateStr: string): 'weekday' | 'weekend' {
    const parts = dateStr.split('-');
    const date = new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    const dayOfWeek = date.getDay();
    return (dayOfWeek === 0 || dayOfWeek === 6) ? 'weekend' : 'weekday';
  }

  calculateSlotPricingForDay(slotTime: string, duration: number, dayType: 'weekday' | 'weekend', sportGameDetails?: any): SlotPricingInfo {
    const gameDetailsToUse = sportGameDetails || this.gameDetails;
    let peakSlotStartTime: any, totalPeakHalfHours: any, generatePeakHalfHourRanges: any, peakHalfHours: any, courtCost: any;
    const slotRanges = this.generateGameHalfHourlyRanges(slotTime, duration);
    
    if (dayType === 'weekday') {
      peakSlotStartTime = (gameDetailsToUse.timing.weekdayPeakHoursStartTime).slice(-8);
      totalPeakHalfHours = this.calculateHours(gameDetailsToUse.timing.weekdayPeakHoursStartTime, gameDetailsToUse.timing.weekdayPeakHoursEndTime);
      generatePeakHalfHourRanges = this.generateGameHalfHourlyRanges(peakSlotStartTime, totalPeakHalfHours * 30);
      peakHalfHours = this.timeSlotMatches(slotRanges, generatePeakHalfHourRanges);
      courtCost = ((peakHalfHours * gameDetailsToUse.weekdayPeakHoursHourlyRate +
        (slotRanges.length - peakHalfHours) * gameDetailsToUse.weekdayHourlyRate) / 2) * this.price;
      return {
        courtCost,
        peakHoursDuration: peakHalfHours / 2.0,
        nonPeakHoursDuration: (slotRanges.length - peakHalfHours) / 2.0,
        nonPeakPricePerHour: parseFloat((gameDetailsToUse.weekdayPeakHoursHourlyRate).toFixed(2)),
        peakPricePerHour: parseFloat((gameDetailsToUse.weekdayHourlyRate).toFixed(2))
      };
    } else {
      peakSlotStartTime = (gameDetailsToUse.timing.weekendPeakHoursStartTime).slice(-8);
      totalPeakHalfHours = this.calculateHours(gameDetailsToUse.timing.weekendPeakHoursStartTime, gameDetailsToUse.timing.weekendPeakHoursEndTime);
      generatePeakHalfHourRanges = this.generateGameHalfHourlyRanges(peakSlotStartTime, totalPeakHalfHours * 30);
      peakHalfHours = this.timeSlotMatches(slotRanges, generatePeakHalfHourRanges);
      courtCost = (((peakHalfHours * gameDetailsToUse.weekendPeakHoursHourlyRate) +
        ((slotRanges.length - peakHalfHours) * gameDetailsToUse.weekendHourlyRate)) / 2) * this.price;
      return {
        courtCost,
        peakHoursDuration: peakHalfHours / 2.0,
        nonPeakHoursDuration: (slotRanges.length - peakHalfHours) / 2.0,
        nonPeakPricePerHour: parseFloat((gameDetailsToUse.weekendPeakHoursHourlyRate).toFixed(2)),
        peakPricePerHour: parseFloat((gameDetailsToUse.weekendHourlyRate).toFixed(2))
      };
    }
  }

  private repeatGroupId: string | null = null;
  
  generateRepeatGroupId(): string {
    if (!this.repeatGroupId) {
      this.repeatGroupId = 'RG' + Date.now().toString(36).toUpperCase() + Math.random().toString(36).substring(2, 6).toUpperCase();
    }
    return this.repeatGroupId;
  }

  formatLocalDateTime(date: Date): string {
    const pad = (n: number) => n.toString().padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
      `T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  }

  isSubmitDisabled(): any {
    return ((this.userDetailsForm.get('fullName')?.touched && this.userDetailsForm.get('fullName')?.invalid) || !(this.userDetailsForm.controls['fullName'].value !== '')) ||
      ((this.userDetailsForm.get('email')?.errors?.['required']) || (this.userDetailsForm.get('email')?.errors?.['email']) || (this.userDetailsForm.get('email')?.errors?.['pattern']))
      || (this.userDetailsForm.get('phoneNumber')?.errors?.['required'] || this.userDetailsForm.get('phoneNumber')?.errors?.['pattern'])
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
          if (this.state.bookingType === 'multi' || this.state.bookingType === 'multiCalendar') {
            const originalGameName = this.slotBookingFormData?.gameName || 'Badminton';
            this.router.navigate(['/vision-badminton/dashboard'], {
              queryParams: { name: originalGameName }
            });
          } else {
            this.router.navigate(['/vision-badminton/dashboard'], {
              queryParams: { name: this.slotBookingFormData?.gameName || this.detailsSummary.sport }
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

  buildBookingSummary(): any {
    const venueName = this.completeVenueDetails?.venueDetails?.venueName || 'the venue';
    const sport = this.detailsSummary.sport || this.slotBookingFormData?.gameName || 'Badminton';
    const bookingDate = this.slotBookingFormData?.slotDateValue;
    const court = this.detailsSummary.court || '';
    const totalDurationMins = this.cartSlots.reduce((sum, slot) => sum + slot.durationMinutes, 0);
    let startTimeStr = '';
    let endTimeStr = '';
    if (this.cartSlots.length > 0) {
      const sortedSlots = [...this.cartSlots].sort((a, b) => a.startTime.localeCompare(b.startTime));
      const firstSlot = sortedSlots[0];
      const lastSlot = sortedSlots[sortedSlots.length - 1];
      startTimeStr = this.formatTo12Hour(firstSlot.startTime);
      const lastEndTime = this.gameEndTime(lastSlot.startTime, lastSlot.durationMinutes);
      endTimeStr = this.formatTo12Hour(lastEndTime);
    }
    return {
      sport,
      venueName,
      court,
      bookingDate,
      startTime: startTimeStr,
      endTime: endTimeStr,
      totalDurationMins
    };
  }

  formatTimeDisplay(time24: string): string {
    const [hours, minutes] = time24.split(':').map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }).replace(':', '.');
  }

  formatTo12Hour(time24: string): string {
    const date = new Date(`9999-01-01T${time24}`);
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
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

  getBookingDate(): Date {
    if (this.slotBookingFormData?.slotDateValue) {
      const parts = this.slotBookingFormData.slotDateValue.split('-');
      return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
    }
    if (this.slotBookingFormData?.dateValue) {
      const dateVal = this.slotBookingFormData.dateValue;
      if (typeof dateVal === 'string' && dateVal.includes('-')) {
        const parts = dateVal.split('-');
        return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
      }
      return new Date(dateVal);
    }
    if (this.state?.dateTimeRange) {
      const dateTimeRange = this.state.dateTimeRange;
      if (dateTimeRange instanceof Date) {
        return dateTimeRange;
      }
      if (typeof dateTimeRange === 'string') {
        return new Date(dateTimeRange);
      }
    }
    return new Date();
  }

  formatBookingDate(): string {
    const date = this.getBookingDate();
    const options: Intl.DateTimeFormatOptions = { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    };
    return date.toLocaleDateString('en-US', options);
  }

  getBookingStartTime(): string {
    if (this.cartSlots.length > 0) {
      const sortedSlots = [...this.cartSlots].sort((a, b) => a.startTime.localeCompare(b.startTime));
      return this.formatTo12Hour(sortedSlots[0].startTime);
    }
    if (this.slotBookingFormData?.slotTime) {
      return this.formatTo12Hour(this.slotBookingFormData.slotTime);
    }
    return '09:00 AM';
  }

  getBookingEndTime(): string {
    if (this.cartSlots.length > 0) {
      const sortedSlots = [...this.cartSlots].sort((a, b) => a.startTime.localeCompare(b.startTime));
      const lastSlot = sortedSlots[sortedSlots.length - 1];
      const endTime = this.gameEndTime(lastSlot.startTime, lastSlot.durationMinutes);
      return this.formatTo12Hour(endTime);
    }
    if (this.slotBookingFormData?.slotTime && this.slotBookingFormData?.durationValue) {
      const endTime = this.gameEndTime(this.slotBookingFormData.slotTime, this.slotBookingFormData.durationValue);
      return this.formatTo12Hour(endTime);
    }
    return '10:00 AM';
  }

  onRepeatConfigChange(config: RepeatConfig) {
    this.repeatConfig = config;
    
    if (config.type !== 'none' && config.occurrencePricing && config.occurrencePricing.length > 0) {
      this.courtCost = config.totalCost || 0;
      this.serviceCharge = config.totalServiceFee || 0;
      this.subTotal = this.courtCost + this.serviceCharge;
      this.total = this.subTotal;
    } else {
      this.recalculateCartTotals();
    }
  }

  getRepeatPricingSummary(): { weekdayCount: number; weekendCount: number; weekdayTotal: number; weekendTotal: number } {
    if (!this.repeatConfig?.occurrencePricing) {
      return { weekdayCount: 0, weekendCount: 0, weekdayTotal: 0, weekendTotal: 0 };
    }
    
    let weekdayCount = 0;
    let weekendCount = 0;
    let weekdayTotal = 0;
    let weekendTotal = 0;
    
    for (const pricing of this.repeatConfig.occurrencePricing) {
      if (pricing.dayType === 'weekday') {
        weekdayCount++;
        weekdayTotal += pricing.courtCost;
      } else {
        weekendCount++;
        weekendTotal += pricing.courtCost;
      }
    }
    
    return { weekdayCount, weekendCount, weekdayTotal, weekendTotal };
  }

  isRepeatBooking(): boolean {
    return this.repeatConfig?.type !== 'none' && (this.repeatConfig?.occurrences?.length || 0) > 1;
  }
}
