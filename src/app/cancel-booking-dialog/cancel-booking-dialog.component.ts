import { Component, signal, ViewEncapsulation } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { DomeServiceService } from '../shared/service/dome-service.service';
import { Router } from '@angular/router';
import { NgxUiLoaderService } from 'ngx-ui-loader';

@Component({
  selector: 'app-cancel-booking-dialog',
  templateUrl: './cancel-booking-dialog.component.html',
  styleUrls: ['./cancel-booking-dialog.component.scss'],
  standalone: false
})
export class CancelBookingDialogComponent {
  emailId = signal('');
  otpSent = false;
  otp: string[] = new Array(6).fill('');
  otpInputs = Array(6).fill(0);
  isEmailValid = false;
  message = '';
  constructor(private router: Router,
    public dialogRef: MatDialogRef<CancelBookingDialogComponent>, private domeService: DomeServiceService, private ngxLoader: NgxUiLoaderService
  ) { }

  sendOtp(): void {
    this.ngxLoader.start();
    this.domeService.triggerEmailOtp(this.emailId()).subscribe({
      next: (res: any) => {
        this.otpSent = true;
        this.domeService.showSuccess('OTP sent successfully');
      },
      error: (err: any) => {
        this.otpSent = false;
        console.error('Error:', err.error.error);
        this.domeService.showError(err.error.error);
      }
    });
    this.ngxLoader.stop();
  }

  onCancel(): void {
    this.dialogRef.close(false);
  }

  verifyOtp() {
    this.ngxLoader.start();
    const enteredOtp = this.otp.join('');
    this.domeService.validateEmailOtp(this.emailId(), enteredOtp).subscribe({
      next: (res: any) => {
        console.log('OTP validated successfully');
        this.domeService.showSuccess('OTP validated successfully');
        this.domeService.getAllEmailBookings(this.emailId()).subscribe({
          next: (res: any) => {
            this.dialogRef.close(true);
            this.domeService.allowAccess();
            this.router.navigate(['/vision-badminton/cancelbookings'], {
              state: { bookings: res?.data }
            });
          },
          error: (err: any) => {
            this.domeService.reset();
            console.error('Error:', err);
            this.domeService.showError(err.error.error);
          }
        });
      },
      error: (err: any) => {
        this.domeService.reset();
        console.error('Error:', err.error.error);
        this.domeService.showError(err.error.error);
      }
    });
    this.ngxLoader.stop();
  }

  isValidEmail(email: string): any {
    const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    this.isEmailValid = emailPattern.test(email);
  }

  autoFocusNext(event: any, index: number) {
    const input = event.target;
    if (input.value && index < this.otp.length - 1) {
      const next = document.querySelectorAll('.otp-input')[index + 1] as HTMLInputElement;
      next.focus();
    }
  }

  autoBackspace(event: any, index: number) {
    if (event.key === 'Backspace' && !event.target.value && index > 0) {
      const prev = document.querySelectorAll('.otp-input')[index - 1] as HTMLInputElement;
      prev.focus();
    }
  }
}
