import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface OccurrencePricing {
  date: string;
  dayType: 'weekday' | 'weekend';
  courtCost: number;
  peakHoursDuration: number;
  nonPeakHoursDuration: number;
  peakPricePerHour: number;
  nonPeakPricePerHour: number;
}

export interface RepeatConfig {
  type: 'none' | 'daily' | 'weekly' | 'monthly';
  dailyRule?: 'weekdays' | 'weekends' | 'every';
  dailyInterval?: number;
  weeklyInterval?: number;
  weeklyDays?: string[];
  monthlyInterval?: number;
  monthlyWeek?: string;
  monthlyDay?: string;
  endType: 'date' | 'occurrences';
  endDate?: Date;
  endOccurrences?: number;
  exceptions: string[];
  occurrences: string[];
  occurrencePricing?: OccurrencePricing[];
  totalCost?: number;
  totalServiceFee?: number;
  grandTotal?: number;
}

export interface CartSlotInfo {
  fieldName: string;
  startTime: string;
  durationMinutes: number;
  selectedSport?: string;
}

export interface GameRates {
  weekdayHourlyRate: number;
  weekdayPeakHoursHourlyRate: number;
  weekendHourlyRate: number;
  weekendPeakHoursHourlyRate: number;
  timing: {
    weekdayPeakHoursStartTime: string;
    weekdayPeakHoursEndTime: string;
    weekendPeakHoursStartTime: string;
    weekendPeakHoursEndTime: string;
  };
}

@Component({
  selector: 'app-repeat-booking',
  templateUrl: './repeat-booking.component.html',
  styleUrls: ['./repeat-booking.component.scss'],
  standalone: true,
  imports: [CommonModule, FormsModule]
})
export class RepeatBookingComponent implements OnInit {
  @Input() bookingDate: Date = new Date();
  @Input() bookingStartTime: string = '09:00';
  @Input() bookingEndTime: string = '10:00';
  @Input() cartSlots: CartSlotInfo[] = [];
  @Input() gameDetails: GameRates | null = null;
  @Input() allGameDetails: any[] = [];
  @Output() repeatConfigChange = new EventEmitter<RepeatConfig>();

  repeatType: 'none' | 'daily' | 'weekly' | 'monthly' = 'none';
  
  dailyRule: 'weekdays' | 'weekends' | 'every' = 'weekdays';
  dailyInterval: number = 1;
  
  weeklyInterval: number = 1;
  weeklyDays: string[] = [];
  
  monthlyInterval: number = 1;
  monthlyWeek: string = '';
  monthlyDay: string = '';
  
  endType: 'date' | 'occurrences' = 'date';
  endDate: string = '';
  endOccurrences: number = 2;
  
  exceptions: string[] = [];
  showExceptionsDropdown: boolean = false;
  
  daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  weekOptions = ['1st', '2nd', '3rd', '4th'];
  monthOptions = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  calculatedOccurrences: string[] = [];
  repeatSummary: string = '';

  ngOnInit() {
    const twoWeeksLater = new Date(this.bookingDate);
    twoWeeksLater.setDate(twoWeeksLater.getDate() + 14);
    this.endDate = this.formatDateForInput(twoWeeksLater);
    this.calculateOccurrences();
  }

  onRepeatTypeChange() {
    this.exceptions = [];
    if (this.repeatType === 'weekly' && this.weeklyDays.length === 0) {
      const dayIndex = new Date(this.bookingDate).getDay();
      this.weeklyDays = [this.daysOfWeek[dayIndex]];
    }
    this.calculateOccurrences();
    this.emitConfig();
  }

  onRuleChange() {
    this.exceptions = [];
    this.calculateOccurrences();
    this.emitConfig();
  }

  onEndChange() {
    this.calculateOccurrences();
    this.emitConfig();
  }

  toggleException(dateStr: string) {
    const index = this.exceptions.indexOf(dateStr);
    if (index > -1) {
      this.exceptions.splice(index, 1);
    } else {
      this.exceptions.push(dateStr);
    }
    this.calculateOccurrences();
    this.emitConfig();
  }

  isException(dateStr: string): boolean {
    return this.exceptions.includes(dateStr);
  }

  toggleWeeklyDay(day: string) {
    const index = this.weeklyDays.indexOf(day);
    if (index > -1) {
      if (this.weeklyDays.length > 1) {
        this.weeklyDays.splice(index, 1);
      }
    } else {
      this.weeklyDays.push(day);
    }
    this.onRuleChange();
  }

  isWeeklyDaySelected(day: string): boolean {
    return this.weeklyDays.includes(day);
  }

  calculateOccurrences() {
    this.calculatedOccurrences = [];
    if (this.repeatType === 'none') {
      this.repeatSummary = '';
      return;
    }

    const startDate = this.parseLocalDate(this.bookingDate);
    const maxIterations = 730;
    const endDateLimit = this.endType === 'date' 
      ? this.parseLocalDate(this.endDate) 
      : new Date(startDate.getTime() + 365 * 24 * 60 * 60 * 1000);
    
    // Always include the selected booking date first
    const startDateStr = this.formatLocalDateStr(startDate);
    if (!this.exceptions.includes(startDateStr)) {
      this.calculatedOccurrences.push(startDateStr);
      if (this.endType === 'occurrences' && this.calculatedOccurrences.length >= this.endOccurrences) {
        this.buildSummary();
        return;
      }
    }
    
    // Then apply rule for subsequent dates
    let currentDate = new Date(startDate);
    currentDate.setDate(currentDate.getDate() + 1);
    let iterations = 0;

    while (iterations < maxIterations && currentDate <= endDateLimit) {
      if (this.isValidOccurrenceForRule(currentDate)) {
        const dateStr = this.formatLocalDateStr(currentDate);
        if (!this.exceptions.includes(dateStr)) {
          this.calculatedOccurrences.push(dateStr);
          if (this.endType === 'occurrences' && this.calculatedOccurrences.length >= this.endOccurrences) {
            break;
          }
        }
      }
      currentDate.setDate(currentDate.getDate() + 1);
      iterations++;
    }

    this.buildSummary();
  }

  isValidOccurrenceForRule(date: Date): boolean {
    const dayOfWeek = date.getDay();
    const startDate = this.parseLocalDate(this.bookingDate);

    switch (this.repeatType) {
      case 'daily':
        if (this.dailyRule === 'weekdays') {
          return dayOfWeek >= 1 && dayOfWeek <= 5;
        } else if (this.dailyRule === 'weekends') {
          return dayOfWeek === 0 || dayOfWeek === 6;
        } else {
          const daysDiff = Math.floor((date.getTime() - startDate.getTime()) / (24 * 60 * 60 * 1000));
          return daysDiff % this.dailyInterval === 0;
        }
      
      case 'weekly':
        const dayName = this.daysOfWeek[dayOfWeek];
        if (!this.weeklyDays.includes(dayName)) return false;
        const weeksDiff = Math.floor((date.getTime() - startDate.getTime()) / (7 * 24 * 60 * 60 * 1000));
        return weeksDiff % this.weeklyInterval === 0 || date.getTime() === startDate.getTime();
      
      case 'monthly':
        if (!this.monthlyWeek || !this.monthlyDay) return false;
        const targetDayIndex = this.daysOfWeek.indexOf(this.monthlyDay);
        const weekNum = this.weekOptions.indexOf(this.monthlyWeek) + 1;
        const nthDay = this.getNthDayOfMonth(date.getFullYear(), date.getMonth(), targetDayIndex, weekNum);
        if (!nthDay) return false;
        if (date.getDate() !== nthDay.getDate()) return false;
        const monthsDiff = (date.getFullYear() - startDate.getFullYear()) * 12 + (date.getMonth() - startDate.getMonth());
        return monthsDiff % this.monthlyInterval === 0 && monthsDiff >= 0;
      
      default:
        return false;
    }
  }

  getNthDayOfMonth(year: number, month: number, dayOfWeek: number, n: number): Date | null {
    const firstDay = new Date(year, month, 1);
    let firstOccurrence = firstDay.getDate() + (dayOfWeek - firstDay.getDay() + 7) % 7;
    const targetDate = firstOccurrence + (n - 1) * 7;
    const result = new Date(year, month, targetDate);
    if (result.getMonth() !== month) return null;
    return result;
  }

  buildSummary() {
    const startDate = this.parseLocalDate(this.bookingDate);
    const startDateStr = this.formatDateDisplay(startDate);
    let ruleDesc = '';

    switch (this.repeatType) {
      case 'daily':
        if (this.dailyRule === 'weekdays') {
          ruleDesc = 'On Monday, Tuesday, Wednesday, Thursday, Friday';
        } else if (this.dailyRule === 'weekends') {
          ruleDesc = 'On Saturday, Sunday';
        } else {
          ruleDesc = `Every ${this.dailyInterval} day(s)`;
        }
        break;
      case 'weekly':
        ruleDesc = `Every ${this.weeklyInterval} week(s) on ${this.weeklyDays.join(', ')}`;
        break;
      case 'monthly':
        ruleDesc = `Every ${this.monthlyInterval} month(s) on ${this.monthlyWeek} ${this.monthlyDay}`;
        break;
    }

    let endDesc = '';
    if (this.endType === 'date') {
      const endDateObj = this.parseLocalDate(this.endDate);
      endDesc = `End by ${this.formatDateDisplay(endDateObj)}, at ${this.bookingEndTime}`;
    } else {
      endDesc = `End after ${this.endOccurrences} occurrence(s)`;
    }

    const occList = this.calculatedOccurrences.slice(0, 3).join(', ');
    const moreCount = this.calculatedOccurrences.length > 3 ? `, ..., ${this.calculatedOccurrences[this.calculatedOccurrences.length - 1]}` : '';

    this.repeatSummary = `Repeat summary: ${ruleDesc}. Begin on ${startDateStr} at ${this.bookingStartTime}. ${endDesc}. Occurrences: ${occList}${moreCount}.`;
  }

  parseLocalDate(dateInput: Date | string): Date {
    if (dateInput instanceof Date) {
      return new Date(dateInput.getFullYear(), dateInput.getMonth(), dateInput.getDate());
    }
    const parts = dateInput.split('-');
    return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
  }

  formatDateStr(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  formatLocalDateStr(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  formatDateForInput(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  formatDateDisplay(date: Date): string {
    const options: Intl.DateTimeFormatOptions = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString('en-US', options);
  }

  getAllPossibleDates(): string[] {
    const dates: string[] = [];
    const startDate = this.parseLocalDate(this.bookingDate);
    const endDateLimit = this.endType === 'date' 
      ? this.parseLocalDate(this.endDate) 
      : new Date(startDate.getTime() + 365 * 24 * 60 * 60 * 1000);
    const maxIterations = 730;
    
    // Always include the booking date first
    dates.push(this.formatLocalDateStr(startDate));
    
    let currentDate = new Date(startDate);
    currentDate.setDate(currentDate.getDate() + 1);
    let iterations = 0;

    while (iterations < maxIterations && currentDate <= endDateLimit) {
      if (this.isValidOccurrenceForRule(currentDate)) {
        dates.push(this.formatLocalDateStr(currentDate));
        if (this.endType === 'occurrences' && dates.length >= this.endOccurrences + this.exceptions.length) {
          break;
        }
      }
      currentDate.setDate(currentDate.getDate() + 1);
      iterations++;
    }
    return dates;
  }

  getExceptionsDisplay(): string {
    if (this.exceptions.length === 0) {
      return 'No exceptions';
    }
    return this.exceptions.join(', ');
  }

  getDayType(dateStr: string): 'weekday' | 'weekend' {
    const date = this.parseLocalDate(dateStr);
    const dayOfWeek = date.getDay();
    return (dayOfWeek === 0 || dayOfWeek === 6) ? 'weekend' : 'weekday';
  }

  getGameDetailsBySport(sportName: string): GameRates | null {
    if (this.allGameDetails.length > 0) {
      const sportDetails = this.allGameDetails.find((game: any) => game.name === sportName);
      if (sportDetails) return sportDetails;
    }
    return this.gameDetails;
  }

  calculateOccurrencePricing(): OccurrencePricing[] {
    if (!this.gameDetails || this.cartSlots.length === 0) {
      return [];
    }

    const pricing: OccurrencePricing[] = [];

    for (const dateStr of this.calculatedOccurrences) {
      const dayType = this.getDayType(dateStr);
      let totalCourtCost = 0;
      let totalPeakHours = 0;
      let totalNonPeakHours = 0;
      let peakRate = 0;
      let nonPeakRate = 0;

      for (const slot of this.cartSlots) {
        const sportDetails = this.getGameDetailsBySport(slot.selectedSport || '');
        const gameRates = sportDetails || this.gameDetails;
        
        if (!gameRates) continue;

        const slotPricing = this.calculateSlotPricingForDay(
          slot.startTime, 
          slot.durationMinutes, 
          dayType, 
          gameRates
        );

        totalCourtCost += slotPricing.courtCost;
        totalPeakHours += slotPricing.peakHoursDuration;
        totalNonPeakHours += slotPricing.nonPeakHoursDuration;
        peakRate = slotPricing.peakPricePerHour;
        nonPeakRate = slotPricing.nonPeakPricePerHour;
      }

      pricing.push({
        date: dateStr,
        dayType,
        courtCost: totalCourtCost,
        peakHoursDuration: totalPeakHours,
        nonPeakHoursDuration: totalNonPeakHours,
        peakPricePerHour: peakRate,
        nonPeakPricePerHour: nonPeakRate
      });
    }

    return pricing;
  }

  calculateSlotPricingForDay(slotTime: string, duration: number, dayType: 'weekday' | 'weekend', gameRates: GameRates): OccurrencePricing {
    const slotRanges = this.generateGameHalfHourlyRanges(slotTime, duration);
    let peakSlotStartTime: string;
    let totalPeakHalfHours: number;
    let peakHalfHours: number;
    let courtCost: number;
    let peakPricePerHour: number;
    let nonPeakPricePerHour: number;

    if (dayType === 'weekday') {
      peakSlotStartTime = gameRates.timing.weekdayPeakHoursStartTime.slice(-8);
      totalPeakHalfHours = this.calculatePeakHalfHours(
        gameRates.timing.weekdayPeakHoursStartTime, 
        gameRates.timing.weekdayPeakHoursEndTime
      );
      const generatePeakHalfHourRanges = this.generateGameHalfHourlyRanges(peakSlotStartTime, totalPeakHalfHours * 30);
      peakHalfHours = this.timeSlotMatches(slotRanges, generatePeakHalfHourRanges);
      courtCost = ((peakHalfHours * gameRates.weekdayPeakHoursHourlyRate +
        (slotRanges.length - peakHalfHours) * gameRates.weekdayHourlyRate) / 2);
      nonPeakPricePerHour = parseFloat((gameRates.weekdayPeakHoursHourlyRate).toFixed(2));
      peakPricePerHour = parseFloat((gameRates.weekdayHourlyRate).toFixed(2));
    } else {
      peakSlotStartTime = gameRates.timing.weekendPeakHoursStartTime.slice(-8);
      totalPeakHalfHours = this.calculatePeakHalfHours(
        gameRates.timing.weekendPeakHoursStartTime, 
        gameRates.timing.weekendPeakHoursEndTime
      );
      const generatePeakHalfHourRanges = this.generateGameHalfHourlyRanges(peakSlotStartTime, totalPeakHalfHours * 30);
      peakHalfHours = this.timeSlotMatches(slotRanges, generatePeakHalfHourRanges);
      courtCost = ((peakHalfHours * gameRates.weekendPeakHoursHourlyRate +
        (slotRanges.length - peakHalfHours) * gameRates.weekendHourlyRate) / 2);
      nonPeakPricePerHour = parseFloat((gameRates.weekendPeakHoursHourlyRate).toFixed(2));
      peakPricePerHour = parseFloat((gameRates.weekendHourlyRate).toFixed(2));
    }

    return {
      date: '',
      dayType,
      courtCost,
      peakHoursDuration: peakHalfHours / 2.0,
      nonPeakHoursDuration: (slotRanges.length - peakHalfHours) / 2.0,
      peakPricePerHour,
      nonPeakPricePerHour
    };
  }

  generateGameHalfHourlyRanges(startTime: string, totalMinutes: number): string[] {
    const [startHour, startMinute, startSecond] = startTime.split(':').map(Number);
    const ranges: string[] = [];
    const totalHalfHours = Math.ceil(totalMinutes / 30);
    for (let i = 0; i < totalHalfHours; i++) {
      const start = new Date();
      start.setHours(startHour, startMinute + i * 30, startSecond || 0, 0);
      const end = new Date(start);
      end.setMinutes(start.getMinutes() + 30);
      const format = (date: Date) => date.toTimeString().split(' ')[0];
      ranges.push(`${format(start)} - ${format(end)}`);
    }
    return ranges;
  }

  calculatePeakHalfHours(startDateTime: string, endDateTime: string): number {
    const start = new Date(startDateTime).getTime();
    const end = new Date(endDateTime).getTime();
    const halfHour = 30 * 60 * 1000;
    return Math.floor((end - start) / halfHour);
  }

  timeSlotMatches(slotRanges: string[], peakRanges: string[]): number {
    let matches = 0;
    for (const slot of slotRanges) {
      if (peakRanges.includes(slot)) matches++;
    }
    return matches;
  }

  emitConfig() {
    const occurrencePricing = this.calculateOccurrencePricing();
    const totalCost = occurrencePricing.reduce((sum, p) => sum + p.courtCost, 0);
    const totalServiceFee = totalCost / 100;
    const grandTotal = totalCost + totalServiceFee;

    const config: RepeatConfig = {
      type: this.repeatType,
      endType: this.endType,
      endDate: this.endType === 'date' ? new Date(this.endDate) : undefined,
      endOccurrences: this.endType === 'occurrences' ? this.endOccurrences : undefined,
      exceptions: [...this.exceptions],
      occurrences: [...this.calculatedOccurrences],
      occurrencePricing,
      totalCost,
      totalServiceFee,
      grandTotal
    };

    if (this.repeatType === 'daily') {
      config.dailyRule = this.dailyRule;
      config.dailyInterval = this.dailyInterval;
    } else if (this.repeatType === 'weekly') {
      config.weeklyInterval = this.weeklyInterval;
      config.weeklyDays = [...this.weeklyDays];
    } else if (this.repeatType === 'monthly') {
      config.monthlyInterval = this.monthlyInterval;
      config.monthlyWeek = this.monthlyWeek;
      config.monthlyDay = this.monthlyDay;
    }

    this.repeatConfigChange.emit(config);
  }
}
