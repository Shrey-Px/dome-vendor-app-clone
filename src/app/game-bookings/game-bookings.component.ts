import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { DomeServiceService } from '../shared/service/dome-service.service';
import { MatDialog } from '@angular/material/dialog';
import { ConfirmationPopoverComponent } from '../shared/confirmation-popover/confirmation-popover.component';

@Component({
  selector: 'app-game-bookings',
  templateUrl: './game-bookings.component.html',
  styleUrls: ['./game-bookings.component.scss']
})
export class GameBookingsComponent {
  bookings: any = [];
  constructor(private router: Router, private dialog: MatDialog, private domeService: DomeServiceService) {
    const navigation: any = this.router.getCurrentNavigation();
    this.bookings = ((navigation.extras.state as any)?.bookings).filter((booking: any) => booking.bookingStatus === 'Booked');
  }

  getTime(date: any) {
    const dateTime = new Date(date);
    return dateTime.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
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
              // this.bookings = this.bookings.filter((booking: any) => booking.bookingId !== bookingId);
              this.domeService.showSuccess('Booking Cancelled Successfully');
              this.router.navigate(['/vision-badminton/Home']);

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
}
