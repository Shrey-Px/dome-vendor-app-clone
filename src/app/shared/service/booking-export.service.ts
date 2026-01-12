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

    const data = bookings.map(booking => {
      const details = booking.booking_details || {};
      const paymentStatus = this.getPaymentStatusForExport(booking);
      
      const startTime = this.formatTime(details.startTime);
      const endTime = this.formatTime(details.endTime);
      const timeRange = startTime && endTime ? `${startTime} - ${endTime}` : '';
      
      const checkInDate = this.formatDate(details.startTime || details.bookingDate);
      const bookingCreatedDate = this.formatDate(details.bookingDate || details.startTime);
      
      return [
        booking.bookingId || '',
        bookingCreatedDate,
        checkInDate,
        timeRange,
        details.fieldName || details.courtNumber || '',
        details.gameName || '',
        details.customerName || '',
        details.customerPhone || '',
        details.bookingStatus || '',
        paymentStatus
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
    
    const bookingsByDateAndCourt: { [key: string]: { [court: string]: string[] } } = {};
    
    bookings.forEach(booking => {
      const details = booking.booking_details || {};
      const startTime = details.startTime;
      if (!startTime) return;
      
      const bookingDate = new Date(startTime);
      if (bookingDate.getMonth() + 1 !== month || bookingDate.getFullYear() !== year) return;
      
      const dayOfMonth = bookingDate.getDate();
      const court = details.fieldName || details.courtNumber || '';
      const timeStr = this.formatTimeRange(details.startTime, details.endTime);
      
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
