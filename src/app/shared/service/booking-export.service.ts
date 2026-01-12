import { Injectable } from '@angular/core';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

@Injectable({
  providedIn: 'root'
})
export class BookingExportService {

  exportBookingsToExcel(bookings: any[], month: number, year: number, courts: any[]): void {
    if (!bookings || bookings.length === 0) {
      return;
    }

    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                        'July', 'August', 'September', 'October', 'November', 'December'];
    const monthName = monthNames[month - 1];
    const fileName = `Bookings_${monthName}_${year}.xlsx`;

    const workbook = XLSX.utils.book_new();

    const listSheet = this.createListSheet(bookings);
    XLSX.utils.book_append_sheet(workbook, listSheet, 'Booking List');

    const calendarSheet = this.createCalendarSheet(bookings, month, year, courts);
    XLSX.utils.book_append_sheet(workbook, calendarSheet, 'Calendar View');

    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(blob, fileName);
  }

  private createListSheet(bookings: any[]): XLSX.WorkSheet {
    const headers = [
      'Booking ID',
      'Booking Date',
      'Check-in Date',
      'Time',
      'Court',
      'Sport',
      'Customer Name',
      'Contact',
      'Booking Status',
      'Payment Status'
    ];

    const consolidatedBookings = this.consolidateBookingsForList(bookings);
    
    const data = consolidatedBookings.map(booking => {
      const startTime = this.formatTime(booking.startTime);
      const endTime = this.formatTime(booking.endTime);
      const timeRange = startTime && endTime ? `${startTime} - ${endTime}` : '';
      
      const checkInDate = this.formatDate(booking.startTime || booking.bookingDate);
      const bookingCreatedDate = this.formatDate(booking.bookingDate || booking.startTime);
      
      return [
        booking.bookingId || '',
        bookingCreatedDate,
        checkInDate,
        timeRange,
        booking.court || '',
        booking.gameName || '',
        booking.customerName || '',
        booking.customerPhone || '',
        booking.bookingStatus || '',
        booking.paymentStatus
      ];
    });

    data.sort((a, b) => {
      const dateA = this.parseDateString(String(a[2]));
      const dateB = this.parseDateString(String(b[2]));
      if (dateA !== dateB) return dateA - dateB;
      const courtA = String(a[4]);
      const courtB = String(b[4]);
      if (courtA !== courtB) return courtA.localeCompare(courtB);
      return String(a[3]).localeCompare(String(b[3]));
    });

    const sheetData = [headers, ...data];

    const ws = XLSX.utils.aoa_to_sheet(sheetData);
    
    ws['!cols'] = [
      { wch: 15 },
      { wch: 12 },
      { wch: 12 },
      { wch: 22 },
      { wch: 12 },
      { wch: 12 },
      { wch: 20 },
      { wch: 15 },
      { wch: 12 },
      { wch: 12 }
    ];

    const rowHeights: XLSX.RowInfo[] = [];
    for (let i = 0; i <= data.length; i++) {
      rowHeights.push({ hpt: 25 });
    }
    ws['!rows'] = rowHeights;

    return ws;
  }

  private createCalendarSheet(bookings: any[], month: number, year: number, courts: any[]): XLSX.WorkSheet {
    const lastDay = new Date(year, month, 0);
    const daysInMonth = lastDay.getDate();
    
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                        'July', 'August', 'September', 'October', 'November', 'December'];
    const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

    const courtNames = courts.map((c: any) => c.field_name || c.fieldName || `Court ${c}`);
    
    const consolidatedBookings = this.consolidateBookings(bookings);
    
    const bookingsByDateAndCourt: { [key: string]: { [court: string]: string[] } } = {};
    
    consolidatedBookings.forEach(booking => {
      const startTime = booking.startTime;
      if (!startTime) return;
      
      const bookingDate = new Date(startTime);
      if (bookingDate.getMonth() + 1 !== month || bookingDate.getFullYear() !== year) return;
      
      const dayOfMonth = bookingDate.getDate();
      const court = booking.court;
      const timeStr = this.formatTimeRange(booking.startTime, booking.endTime);
      
      if (!bookingsByDateAndCourt[dayOfMonth]) {
        bookingsByDateAndCourt[dayOfMonth] = {};
      }
      if (!bookingsByDateAndCourt[dayOfMonth][court]) {
        bookingsByDateAndCourt[dayOfMonth][court] = [];
      }
      bookingsByDateAndCourt[dayOfMonth][court].push(timeStr);
    });

    const sheetData: any[][] = [];
    
    sheetData.push([`${monthNames[month - 1]} ${year}`, ...courtNames.map(() => '')]);
    
    const headerRow = ['', ...courtNames];
    sheetData.push(headerRow);

    for (let day = 1; day <= daysInMonth; day++) {
      const currentDate = new Date(year, month - 1, day);
      const dayName = dayNames[currentDate.getDay()];
      const dateLabel = `${dayName} ${day}`;
      
      const row: any[] = [dateLabel];
      
      courtNames.forEach((courtName: string) => {
        const timesForCourt = bookingsByDateAndCourt[day]?.[courtName] || [];
        timesForCourt.sort();
        const cellContent = timesForCourt.join('\n');
        row.push(cellContent);
      });
      
      sheetData.push(row);
    }

    const ws = XLSX.utils.aoa_to_sheet(sheetData);
    
    const colWidths = [{ wch: 10 }];
    courtNames.forEach(() => colWidths.push({ wch: 18 }));
    ws['!cols'] = colWidths;

    const rowHeights: XLSX.RowInfo[] = [];
    for (let i = 0; i < sheetData.length; i++) {
      rowHeights.push({ hpt: 40 });
    }
    ws['!rows'] = rowHeights;

    return ws;
  }

  private consolidateBookingsForList(bookings: any[]): any[] {
    const groupedByIdAndCourt: { [key: string]: any[] } = {};
    
    bookings.forEach(booking => {
      const details = booking.booking_details || {};
      const bookingId = booking.bookingId || '';
      const court = details.fieldName || details.courtNumber || '';
      const key = `${bookingId}|${court}`;
      
      if (!groupedByIdAndCourt[key]) {
        groupedByIdAndCourt[key] = [];
      }
      groupedByIdAndCourt[key].push({
        booking,
        startTime: new Date(details.startTime).getTime(),
        endTime: new Date(details.endTime).getTime()
      });
    });
    
    const consolidatedList: any[] = [];
    
    Object.keys(groupedByIdAndCourt).forEach(key => {
      const slots = groupedByIdAndCourt[key];
      
      slots.sort((a: any, b: any) => a.startTime - b.startTime);
      
      const firstBooking = slots[0].booking;
      const details = firstBooking.booking_details || {};
      
      let earliestStart = slots[0].startTime;
      let latestEnd = slots[0].endTime;
      
      slots.forEach((slot: any) => {
        if (slot.startTime < earliestStart) earliestStart = slot.startTime;
        if (slot.endTime > latestEnd) latestEnd = slot.endTime;
      });
      
      consolidatedList.push({
        bookingId: firstBooking.bookingId,
        court: details.fieldName || details.courtNumber || '',
        startTime: new Date(earliestStart).toISOString(),
        endTime: new Date(latestEnd).toISOString(),
        bookingDate: details.bookingDate,
        gameName: details.gameName || '',
        customerName: details.customerName || '',
        customerPhone: details.customerPhone || '',
        bookingStatus: details.bookingStatus || '',
        paymentStatus: this.getPaymentStatusForExport(firstBooking)
      });
    });
    
    return consolidatedList;
  }

  private consolidateBookings(bookings: any[]): { bookingId: string; court: string; startTime: string; endTime: string }[] {
    const groupedByIdAndCourt: { [key: string]: any[] } = {};
    
    bookings.forEach(booking => {
      const details = booking.booking_details || {};
      const bookingId = booking.bookingId || '';
      const court = details.fieldName || details.courtNumber || '';
      const key = `${bookingId}|${court}`;
      
      if (!groupedByIdAndCourt[key]) {
        groupedByIdAndCourt[key] = [];
      }
      groupedByIdAndCourt[key].push({
        bookingId,
        court,
        startTime: details.startTime,
        endTime: details.endTime
      });
    });
    
    const consolidatedList: { bookingId: string; court: string; startTime: string; endTime: string }[] = [];
    
    Object.keys(groupedByIdAndCourt).forEach(key => {
      const slots = groupedByIdAndCourt[key];
      
      slots.sort((a: any, b: any) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
      
      let currentGroup: { bookingId: string; court: string; startTime: string; endTime: string } | null = null;
      
      slots.forEach((slot: any) => {
        if (!currentGroup) {
          currentGroup = {
            bookingId: slot.bookingId,
            court: slot.court,
            startTime: slot.startTime,
            endTime: slot.endTime
          };
        } else {
          const currentEnd = new Date(currentGroup.endTime).getTime();
          const slotStart = new Date(slot.startTime).getTime();
          
          if (slotStart <= currentEnd) {
            const slotEnd = new Date(slot.endTime).getTime();
            if (slotEnd > currentEnd) {
              currentGroup.endTime = slot.endTime;
            }
          } else {
            consolidatedList.push(currentGroup);
            currentGroup = {
              bookingId: slot.bookingId,
              court: slot.court,
              startTime: slot.startTime,
              endTime: slot.endTime
            };
          }
        }
      });
      
      if (currentGroup) {
        consolidatedList.push(currentGroup);
      }
    });
    
    return consolidatedList;
  }

  private formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return '';
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  }

  private formatTime(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    }).toLowerCase();
  }

  private formatTimeRange(startStr: string, endStr: string): string {
    const start = this.formatTime(startStr);
    const end = this.formatTime(endStr);
    if (start && end) {
      return `${start}-${end}`;
    }
    return start || '';
  }

  private parseDateString(dateStr: string): number {
    if (!dateStr) return 0;
    const parts = dateStr.split('/');
    if (parts.length === 3) {
      return new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0])).getTime();
    }
    return 0;
  }

  private getPaymentStatusForExport(booking: any): string {
    const bookingId = booking?.bookingId;
    if (bookingId && typeof window !== 'undefined' && window.localStorage) {
      try {
        const stored = localStorage.getItem(`payment_status_${bookingId}`);
        if (stored === 'Completed') {
          return 'Completed';
        }
      } catch (e) {
      }
    }
    const details = booking?.booking_details;
    if (details?.paymentStatus === 'Completed') {
      return 'Completed';
    }
    if (details?.isBookedByVendor === true || details?.source === 'web') {
      return details?.paymentStatus || 'Pending';
    }
    return 'Completed';
  }
}
