import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormGroup, FormControl, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { NgSelectModule } from '@ng-select/ng-select';
import { DomeServiceService } from '../shared/service/dome-service.service';
import { NgxUiLoaderService } from 'ngx-ui-loader';
import { MatRippleModule } from '@angular/material/core';
@Component({
  selector: 'app-slot-booking-screen',
  templateUrl: './slot-booking-screen.component.html',
  styleUrls: ['./slot-booking-screen.component.scss'],
  imports: [CommonModule, ReactiveFormsModule, NgSelectModule, MatRippleModule],
  standalone: true
})
export class SlotBookingScreenComponent {
  completeVenueDetails: any;
  timeSlots: any;
  courts: any = [];
  gameDetails: any;
  gameSlotDataDetails: any
  gameCloseTime: any;
  dayType: any;
  fields: any;
  dateTimeRange: any;
  minDate: string = new Date().toISOString().split('T')[0];
  readonly minDuration = 0;
  readonly minBookableDuration = 60;
  readonly maxDuration = 180;
  readonly stepDuration = 30;
  views = ['Calendar', 'Court'];
  gameSelectedBookingView = 'Court';
  durationDisabled: any = true;
  gameName: any = '';
  bookingType: any = '';
  slotBookingdata: any = {};
  data: any = {};
  isMultiSportPickleball: boolean = false;
  currentBookingCourt: string = '';
  displaySportName: string = '';

  slotBookingForm = new FormGroup({
    gameName: new FormControl({ value: null, disabled: false }),
    slotTime: new FormControl({ value: null, disabled: true }),
    courtValue: new FormControl({ value: null, disabled: true }),
    durationValue: new FormControl({ value: this.minDuration, disabled: true }),
    slotDateValue: new FormControl({ value: null, disabled: true })
  });
  constructor(private router: Router, private domeService: DomeServiceService, private ngxLoader: NgxUiLoaderService) {
    this.ngxLoader.start();
    const nav = this.router.getCurrentNavigation();
    this.data = nav?.extras.state;
    this.domeService.venueDetails(this.domeService.venueId).subscribe({
      next: (details: any) => {
        this.completeVenueDetails = details;
        if (this.data) {
          this.bookingType = this.data['type'];
          if (this.bookingType === 'Create New') {
            this.gameName = this.data['game_name'];
            this.slotBookingForm.get('gameName')?.setValue(this.gameName);
            this.onGameChange();
          }
          else if (this.bookingType === 'update') {
            this.slotBookingdata = this.data['slotBookingData'];
            this.isMultiSportPickleball = this.slotBookingdata?.isMultiSportPickleball || false;
            this.currentBookingCourt = this.slotBookingdata?.courtValue || '';
            this.displaySportName = this.slotBookingdata?.originalSport || this.slotBookingdata?.gameName || '';
            this.slotBookingForm.get('gameName')?.setValue(this.slotBookingdata?.gameName);
            this.slotBookingForm.get('slotDateValue')?.setValue(this.slotBookingdata?.slotDateValue);
            this.slotBookingForm.get('durationValue')?.setValue(this.slotBookingdata?.durationValue);
            this.slotBookingForm.get('courtValue')?.setValue(this.slotBookingdata?.courtValue);
            this.slotBookingForm.get('gameName')?.disable();
            this.slotBookingForm.get('slotDateValue')?.disable();
            this.slotBookingForm.get('durationValue')?.disable();
            this.slotBookingForm.get('courtValue')?.enable();
            this.getGameDetails();
            const startDate = new Date(this.slotBookingdata.startTime);
            const hours24 = String(startDate.getHours()).padStart(2, '0');
            const mins = String(startDate.getMinutes()).padStart(2, '0');
            const secs = String(startDate.getSeconds()).padStart(2, '0');
            this.timeSlots = [{
              name: startDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true }),
              value: `${hours24}:${mins}:${secs}`
            }];
            this.slotBookingForm.get('slotTime')?.setValue(this.timeSlots[0].value);
            this.slotBookingForm.get('slotTime')?.disable();
            this.getCourtsDetails();
          }
        }
      },
      error: (err: any) => { console.error('Error:', err) }
    });
    this.ngxLoader.stop();
  }

  ngOnInit() {
    // if (this.domeService.slotBookingFormData) {
    //   this.slotBookingForm.patchValue(this.domeService.slotBookingFormData);
    // }
  }

  onGameChange() {
    this.ngxLoader.start();
    this.slotBookingForm.get('slotTime')?.setValue(null);
    this.slotBookingForm.get('slotTime')?.disable();
    this.slotBookingForm.get('slotDateValue')?.setValue(null);
    this.slotBookingForm.get('durationValue')?.setValue(this.minDuration);
    this.slotBookingForm.get('courtValue')?.setValue(null);
    this.slotBookingForm.get('durationValue')?.disable();
    this.slotBookingForm.get('courtValue')?.disable();
    this.getGameDetails();
    this.isValueSelected(this.slotBookingForm.get('gameName')?.value, 'slotDateValue');
    this.ngxLoader.stop();
  }

  getGameDetails() {
    this.durationDisabled = true;
    this.courts = [];
    this.timeSlots = [];
    this.gameDetails = (this.completeVenueDetails?.venueDetails?.availableGames).find((game: any) => game.name === this.slotBookingForm.get('gameName')?.value);
    this.gameSlotDataDetails = (this.completeVenueDetails?.slots_data?.games).find((game: any) => game.name === this.slotBookingForm.get('gameName')?.value);
    this.domeService.setgameDetails(this.gameDetails);
    this.domeService.setGameSlotDataDetails(this.gameSlotDataDetails);
    this.fields = this.gameSlotDataDetails.fields.map((field: any) => ({
      ...field,
      active: false
    }));
    this.gameName = this.slotBookingForm.get('gameName')?.value as any;
    if (this.gameName === 'Badminton') {
      this.fields = [...this.reorderBadmintonFields([...this.fields], 'Badminton')];
    }
    else if (this.gameName === 'Pickleball') {
      this.fields = [...this.reorderBadmintonFields([...this.fields], 'Pickleball')];
    }
    else {
      this.preparefieldPlacement();
    }
  }

  preparefieldPlacement() {
    const temp = [...this.fields];
    temp.splice(0, 0, { field_name: '', active: false });
    temp.splice(4, 0, { field_name: '', active: false });
    this.fields = temp;
  }

  isValueSelected(value: any, formControlValue: any) {
    const formControl = this.slotBookingForm.get(formControlValue);
    if (value) {
      formControl?.enable();
    } else {
      formControl?.disable();
    }
    formControl?.setValue(null);
  }

  submit() {
    // console.log('Form Value:', this.form.value);
  }

  goToBooKingDetailsPage() {
    if (!this.toProceed()) {
      this.domeService.slotBookingFormData = {
        "gameName": this.slotBookingForm.get('gameName')?.value,
        "slotTime": this.slotBookingForm.get('slotTime')?.value,
        "courtValue": this.slotBookingForm.get('courtValue')?.value,
        "durationValue": this.slotBookingForm.get('durationValue')?.value,
        "slotDateValue": this.slotBookingForm.get('slotDateValue')?.value
      };
      if (this.bookingType === 'update') {
        this.router.navigate(['/vision-badminton/completeYourBooking'], {
          state: { 
            slotBookingForm: this.domeService.slotBookingFormData, 
            bookingId: this.slotBookingdata.bookingID, 
            dateTimeRange: this.dateTimeRange, 
            dayType: this.dayType, 
            bookingType: 'update',
            originalSport: this.displaySportName || this.slotBookingdata?.originalSport || this.slotBookingdata?.gameName
          }
        });
      }
      else {
        this.router.navigate(['/vision-badminton/completeYourBooking'], {
          state: { slotBookingForm: this.domeService.slotBookingFormData, dateTimeRange: this.dateTimeRange, dayType: this.dayType, bookingType: 'multi' }
        });
      }
    }
  }

  backToHomePage() {
    this.router.navigate(['/vision-badminton/dashboard'], {
      queryParams: { name: this.gameName }
    });
  }

  onDateChange() {
    this.ngxLoader.start();
    this.courts = [];
    this.timeSlots = [];
    this.fields = this.fields.map((field: any) => ({
      ...field,
      active: false
    }));
    const dateValue: any = this.slotBookingForm.get('slotDateValue')?.value;
    const day = new Date(dateValue).getDay();
    this.dayType = (day === 0 || day === 6) ? 'weekend' : 'weekday';
    if (this.dayType === "weekend") {
      this.timeSlots = this.generatingHourlyTimes(this.gameDetails?.timing?.weekendOpenTime, this.gameDetails?.timing?.weekendCloseTime);
      this.gameCloseTime = this.formatTime(this.gameDetails?.timing?.weekendCloseTime);
    } else if (this.dayType === "weekday") {
      this.timeSlots = this.generatingHourlyTimes(this.gameDetails?.timing?.weekdayOpenTime, this.gameDetails?.timing?.weekdayCloseTime);
      this.gameCloseTime = this.formatTime(this.gameDetails?.timing?.weekdayCloseTime);
    }
    this.isValueSelected(dateValue, 'slotTime');
    this.slotBookingForm.get('durationValue')?.setValue(this.minDuration);
    this.slotBookingForm.get('courtValue')?.setValue(null);
    this.slotBookingForm.get('durationValue')?.disable();
    this.durationDisabled = true;
    this.slotBookingForm.get('courtValue')?.disable();
    if (this.timeSlots.length === 0) {
      this.slotBookingForm.get('slotTime')?.setValue(null);
      this.slotBookingForm.get('slotTime')?.disable();
    }
    this.ngxLoader.stop();
  }

  onTimeChange() {
    this.ngxLoader.start();
    this.courts = [];
    this.fields = this.fields.map((field: any) => ({
      ...field,
      active: false
    }))
    const timeValue: any = this.slotBookingForm.get('slotTime')?.value;
    if (timeValue < this.gameCloseTime) {
      this.isValueSelected(timeValue, 'durationValue');
      this.slotBookingForm.get('durationValue')?.setValue(this.minDuration);
      this.durationDisabled = false;
    } else {
      this.slotBookingForm.get('durationValue')?.setValue(this.minDuration);
      this.slotBookingForm.get('durationValue')?.disable();
      this.durationDisabled = true;
    }
    this.slotBookingForm.get('courtValue')?.setValue(null);
    this.slotBookingForm.get('courtValue')?.disable();
    this.ngxLoader.stop();
  }

  generatingHourlyTimes(startDate: string, endDate: string): string[] {
    startDate = this.replaceDateInDateTime(startDate, this.slotBookingForm.get('slotDateValue')?.value as any);
    endDate = this.replaceDateInDateTime(endDate, this.slotBookingForm.get('slotDateValue')?.value as any);
    const startTime = new Date(startDate).getTime();
    const endTime = new Date(endDate).getTime();
    const halfHour = 30 * 60 * 1000;
    let index = 0;
    const totalHours = Math.floor((endTime - startTime) / halfHour);
    const timeslot = new Array();
    const presentDateTime = new Date();
    for (let i = 0; i <= totalHours; i++) {
      const date = new Date(startTime + i * halfHour);
      if (this.isToday()) {
        if (this.checkTime(presentDateTime, date)) {
          timeslot[index++] = { name: this.formatTime(date), value: this.formatTime(date, 'seconds') };
        }
      } else {
        timeslot[i] = { name: this.formatTime(date), value: this.formatTime(date, 'seconds') };
      }
    }
    return timeslot;
  }

  replaceDateInDateTime(original: string, newDate: string): string {
    const timePart = original.split('T')[1];
    return `${newDate}T${timePart}`;
  }

  isToday(): boolean {
    const presentDateTime = new Date();
    const inputDate = new Date(this.slotBookingForm.get('slotDateValue')?.value as any + 'T00:00:00');
    inputDate.setHours(0, 0, 0, 0);
    presentDateTime.setHours(0, 0, 0, 0);
    return inputDate.getTime() === presentDateTime.getTime();
  }

  checkTime(presentDateTime: Date, givenDateTime: Date): boolean {
    const presentTImeSeconds = presentDateTime.getHours() * 3600 + presentDateTime.getMinutes() * 60 + presentDateTime.getSeconds();
    const givenTimeSeconds = givenDateTime.getHours() * 3600 + givenDateTime.getMinutes() * 60 + givenDateTime.getSeconds();
    return givenTimeSeconds > presentTImeSeconds;
  }

  formatTime(datetime: Date, type?: any): string {
    const date = new Date(datetime);
    const hours = date.getHours().toString().padStart(2, '0');
    const mins = date.getMinutes().toString().padStart(2, '0');
    const secs = date.getSeconds().toString().padStart(2, '0');
    if (type === 'seconds') {
      return `${hours}:${mins}:${secs}`;
    }
    return `${hours}:${mins}`;
  }

  onDurationChange(incDecvalue?: any) {
    this.ngxLoader.start();
    this.courts = [];
    this.fields = this.fields.map((field: any) => ({
      ...field,
      active: false
    }));
    const current: any = this.slotBookingForm.get('durationValue')?.value;
    if (incDecvalue === 'increment') {
      if (current < this.minBookableDuration) {
        this.slotBookingForm.get('durationValue')?.setValue(this.minBookableDuration);
      } else {
        this.slotBookingForm.get('durationValue')?.setValue(current + this.stepDuration);
      }
    }
    else if (incDecvalue === 'decrement') {
      const newValue = current - this.stepDuration;
      if (newValue < this.minBookableDuration) {
        this.slotBookingForm.get('durationValue')?.setValue(this.minDuration);
      } else {
        this.slotBookingForm.get('durationValue')?.setValue(newValue);
      }
    }
    else {
      this.slotBookingForm.get('durationValue')?.setValue(this.minDuration);
    }
    this.getCourtsDetails();
    this.ngxLoader.stop();
  }

  getCourtsDetails() {
    const duration = (this.slotBookingForm.get('durationValue')?.value as any);
    this.dateTimeRange = this.generatingDateTimeRange(this.slotBookingForm.get('slotDateValue')?.value,
      this.slotBookingForm.get('slotTime')?.value,
      ((this.slotBookingForm.get('durationValue')?.value) as any));
    this.isValueSelected(duration, 'courtValue');
    this.courts = this.getAvailableFields(this.dateTimeRange, this.fields);
    
    const multiSportCourtNames = ['Court 19', 'Court 20', 'Court 21', 'Court 22'];
    
    if (this.isMultiSportPickleball) {
      this.courts = this.courts.filter((court: any) => multiSportCourtNames.includes(court.name));
    }
    
    if (this.bookingType === 'update' && this.currentBookingCourt) {
      this.courts = this.courts.filter((court: any) => court.name !== this.currentBookingCourt);
    }
    
    if (this.slotBookingForm.get('durationValue')?.getRawValue() > 0) {
      this.fields.forEach((field: any) => {
        field.isCurrent = false;
        field.isUnavailableForPickleball = false;
        
        if (this.bookingType === 'update' && field.field_name === this.currentBookingCourt) {
          field.active = true;
          field.isCurrent = true;
        } else if (this.isMultiSportPickleball && !multiSportCourtNames.includes(field.field_name) && field.field_name !== '') {
          field.active = false;
          field.isUnavailableForPickleball = true;
        } else {
          const match = this.courts.find((court: any) => court.name === field.field_name);
          field.active = !!match;
        }
      });
    }
    this.sortCourts();
    if (this.courts.length === 0) {
      this.slotBookingForm.get('courtValue')?.setValue(null);
      this.slotBookingForm.get('courtValue')?.disable();
    }
  }

  sortCourts() {
    this.courts = this.courts.sort((first: any, second: any) => {
      const firstData = parseInt(first.name.replace('Court ', ''), 10);
      const secondData = parseInt(second.name.replace('Court ', ''), 10);
      return firstData - secondData;
    });
  }

  generatingDateTimeRange(date: any, startTime: any, duration: any): string {
    const [hours, minutes] = startTime.split(':').map(Number);
    const start = new Date(date + 'T00:00:00');
    start.setHours(hours, minutes, 0, 0);
    const end = new Date(start.getTime() + duration * 60 * 1000);
    const toIsoTime = (date: Date) =>
      `${date.getFullYear()}-${(date.getMonth() + 1).toString().padStart(2, '0')}` +
      `-${date.getDate().toString().padStart(2, '0')}T` +
      `${date.getHours().toString().padStart(2, '0')}:` +
      `${date.getMinutes().toString().padStart(2, '0')}:00`;
    return `${toIsoTime(start)}-${toIsoTime(end)}` as string;
  }

  getAvailableFields(durationTimeRange: string, fields: any[]): any[] {
    const [startValueA, endValueA] = this.parseRange(durationTimeRange);
    return fields
      .filter(field => {
        if (field.field_name !== '') {
          if (endValueA > new Date(`${this.slotBookingForm.get('slotDateValue')?.value}T${this.gameCloseTime}`).getTime()) {
            return false;
          }
          return this.isOverlappingBooking(field, startValueA, endValueA);
        }
        return false;
      })
      .map(field => ({ name: field.field_name, value: field.field_name }));
  }

  isOverlappingBooking(field: any, startValueA: any, endValueA: any) {
    const booked = this.dayType === "weekend" ? field.timings.weekend.booked : field.timings.weekday.booked;
    return !booked.some((range: any) => {
      if (typeof range !== 'string') return false;
      const [startValueB, endValueB] = this.parseRange(range);
      return startValueA < endValueB && endValueA > startValueB;
    });
  }

  parseRange(range: string): [number, number] {
    const startTime = new Date(range.substring(0, 19).trim()).getTime();
    const endTime = new Date(range.substring(20).trim()).getTime();
    return [startTime, endTime];
  }

  onCourtsChange(event: any) {
    if (event.length === 0) {
      this.slotBookingForm.get('courtValue')?.setValue(null);
    }
  }

  toProceed() {
    return this.slotBookingForm.get('courtValue')?.value === null;
  }

  reorderBadmintonFields(fields: any[], gameName: any) {
    let courtLayout: any = [];
    if (gameName === 'Pickleball') {
      courtLayout = [
        null, null, null, null,
        null, null, null, null,
        2, null, null, null,
        1, null, null, null
      ];
    }
    else if (gameName === 'Badminton') {
      courtLayout = [
        null, 18, 17, 16,
        null, 15, 14, 13,
        22, 12, 11, 10,
        21, 9, 8, 7,
        20, 6, 5, 4,
        19, 3, 2, 1
      ];
    }

    return courtLayout.map((pos: any) => {
      if (pos === null) {
        return {
          field_name: '',
          active: false
        };
      }
      return fields[pos - 1];
    });
  }

  gameSessionBookingView(view: string) {
    this.gameSelectedBookingView = view;
    if (view === 'Calendar') {
      this.router.navigate(['/vision-badminton/dashboard'], {
        queryParams: { name: this.gameName }
      });
    }
  }

  get activePosition() {
    return this.views.indexOf(this.gameSelectedBookingView) * (100 / this.views.length);
  }
}
