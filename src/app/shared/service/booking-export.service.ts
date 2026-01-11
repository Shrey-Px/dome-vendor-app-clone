import { Injectable } from '@angular/core';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

@Injectable({
  providedIn: 'root'
})
export class BookingExportService {

  exportBookingsToExcel(bookings: any[], month: number, year: number): void {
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

    const calendarSheet = this.createCalendarSheet(bookings, month, year);
    XLSX.utils.book_append_sheet(workbook, calendarSheet, 'Calendar View');

    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(blob, fileName);
  }

  private createListSheet(bookings: any[]): XLSX.WorkSheet {
    const headers = [
      'Booking ID',
      'Date',
      'Day',
      'Start Time',
      'End Time',
      'Court',
      'Sport',
      'Customer Name',
      'Contact',
      'Booking Status',
      'Payment Status',
      'Duration (hrs)',
      'Total Price'
    ];

    const data = bookings.map(booking => {
      const details = booking.booking_details || {};
      const bookingDate = new Date(details.bookingDate || booking.bookingDate);
      const dayName = bookingDate.toLocaleDateString('en-US', { weekday: 'long' });
      
      const paymentStatus = this.getPaymentStatusForExport(booking);
      
      return [
        booking.bookingId || '',
        this.formatDate(details.bookingDate || booking.bookingDate),
        dayName,
        details.startTime || '',
        details.endTime || '',
        details.fieldName || details.courtNumber || '',
        details.gameName || '',
        details.userName || '',
        details.userContact || details.userMobile || '',
        details.bookingStatus || '',
        paymentStatus,
        details.totalDuration ? (details.totalDuration / 60).toFixed(1) : '',
        details.totalAmount || details.payableAmount || ''
      ];
    });

    data.sort((a, b) => {
      const dateA = new Date(a[1]).getTime();
      const dateB = new Date(b[1]).getTime();
      if (dateA !== dateB) return dateA - dateB;
      const courtA = String(a[5]);
      const courtB = String(b[5]);
      if (courtA !== courtB) return courtA.localeCompare(courtB);
      return String(a[3]).localeCompare(String(b[3]));
    });

    const sheetData = [headers, ...data];
    
    const totalHours = data.reduce((sum, row) => {
      const val = parseFloat(String(row[11]));
      return sum + (isNaN(val) ? 0 : val);
    }, 0);
    const totalRevenue = data.reduce((sum, row) => {
      const val = parseFloat(String(row[12]));
      return sum + (isNaN(val) ? 0 : val);
    }, 0);
    
    sheetData.push([]);
    sheetData.push(['', '', '', '', '', '', '', '', '', 'TOTALS:', '', totalHours.toFixed(1), totalRevenue.toFixed(2)]);

    return XLSX.utils.aoa_to_sheet(sheetData);
  }

  private createCalendarSheet(bookings: any[], month: number, year: number): XLSX.WorkSheet {
    const firstDay = new Date(year, month - 1, 1);
    const lastDay = new Date(year, month, 0);
    const daysInMonth = lastDay.getDate();
    
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 
                        'July', 'August', 'September', 'October', 'November', 'December'];

    const bookingsByDate: { [key: string]: any[] } = {};
    bookings.forEach(booking => {
      const details = booking.booking_details || {};
      const dateStr = details.bookingDate || booking.bookingDate;
      if (dateStr) {
        const dateKey = this.formatDate(dateStr);
        if (!bookingsByDate[dateKey]) {
          bookingsByDate[dateKey] = [];
        }
        bookingsByDate[dateKey].push(booking);
      }
    });

    const sheetData: any[][] = [];
    
    sheetData.push([`${monthNames[month - 1]} ${year}`]);
    sheetData.push([]);
    sheetData.push(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']);

    let startDayOfWeek = firstDay.getDay();
    startDayOfWeek = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;

    let currentDay = 1;
    let weekRow: any[] = [];

    for (let i = 0; i < startDayOfWeek; i++) {
      weekRow.push('');
    }

    while (currentDay <= daysInMonth) {
      const currentDate = new Date(year, month - 1, currentDay);
      const dateKey = this.formatDate(currentDate.toISOString());
      const dayBookings = bookingsByDate[dateKey] || [];
      
      let cellContent = `${currentDay}`;
      
      if (dayBookings.length > 0) {
        const bookingLines = dayBookings.map(b => {
          const d = b.booking_details || {};
          const time = d.startTime || '';
          const court = d.fieldName || d.courtNumber || '';
          const sport = d.gameName || '';
          return `${time} ${court} - ${sport}`;
        }).slice(0, 5);
        
        cellContent = `${currentDay}\n${bookingLines.join('\n')}`;
        if (dayBookings.length > 5) {
          cellContent += `\n+${dayBookings.length - 5} more`;
        }
      }
      
      weekRow.push(cellContent);
      
      if (weekRow.length === 7) {
        sheetData.push(weekRow);
        weekRow = [];
      }
      
      currentDay++;
    }

    if (weekRow.length > 0) {
      while (weekRow.length < 7) {
        weekRow.push('');
      }
      sheetData.push(weekRow);
    }

    const ws = XLSX.utils.aoa_to_sheet(sheetData);
    
    ws['!cols'] = [
      { wch: 25 }, { wch: 25 }, { wch: 25 }, { wch: 25 }, 
      { wch: 25 }, { wch: 25 }, { wch: 25 }
    ];

    return ws;
  }

  private formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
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
