import { NgIf } from '@angular/common';
import { Component, Input } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { AuthService } from 'src/app/auth.service';
import { CancelBookingDialogComponent } from 'src/app/cancel-booking-dialog/cancel-booking-dialog.component';
import { LogoutConfirmationDialogComponent } from 'src/app/logout-confirmation-dialog/logout-confirmation-dialog.component';
@Component({
  selector: 'app-header',
  templateUrl: './header.component.html',
  styleUrls: ['./header.component.scss'],
  imports: [NgIf],
  standalone: true
})
export class HeaderComponent {
  @Input() url: any;
  constructor(private dialog: MatDialog, private router: Router, private auth: AuthService) { }

  openCancelBookingDialog(): void {
    const dialogRef = this.dialog.open(CancelBookingDialogComponent, {
      autoFocus: false,
      width: '390px',
      disableClose: true,
      panelClass: 'cancel-booking-dialog-container'
    });
    document.querySelector('.dome-container')?.classList.add('blur');
    dialogRef.afterClosed().subscribe(result => {
      document.querySelector('.dome-container')?.classList.remove('blur');

      if (result) {
        // this.onsubmit();
      }
    });
  }

  goToHomeScreen() {
    this.router.navigate(['/vision-badminton/Home']);
  }

  logoutConfirmation() {
    const dialogRef = this.dialog.open(LogoutConfirmationDialogComponent, {
      autoFocus: false,
      width: '390px',
      disableClose: true,
      panelClass: 'logout-confirmation-container'
    });
    document.querySelector('.dome-container')?.classList.add('blur');
    dialogRef.afterClosed().subscribe(result => {
      document.querySelector('.dome-container')?.classList.remove('blur');
      if (result) {
        this.auth.logout();
        this.router.navigate(['/vision-badminton/login']);
      }
    });
  }

  // goToSlotBooking() {
  //   this.router.navigate(['/vision-badminton/slotbooking']);
  // }
}
