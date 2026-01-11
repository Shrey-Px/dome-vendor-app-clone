import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { trigger, transition, style, animate, keyframes } from '@angular/animations';


@Component({
  selector: 'app-payment-success',
  templateUrl: './payment-success.component.html',
  styleUrls: ['./payment-success.component.scss'],
  animations: [
    trigger('checkAni', [
      transition(':enter', [
        animate('500ms ease-out', keyframes([
          style({ transform: 'scale(0)', opacity: 0, offset: 0 }),
          style({ transform: 'scale(1.2)', opacity: 1, offset: 0.7 }),
          style({ transform: 'scale(1)', opacity: 1, offset: 1.0 }),
        ]))
      ])
    ])
  ]
})
export class PaymentSuccessComponent {

  amount: any;
  bookingDetails = "";
  bookingSummary: any = null;

  constructor(private router: Router) {
    const navigation = this.router.getCurrentNavigation();
    const state = navigation?.extras.state as any;
    if (state?.bookingSummary) {
      this.bookingSummary = state.bookingSummary;
      this.buildBookingDetailsMessage();
    }
  }

  ngOnInit(): void { }

  buildBookingDetailsMessage() {
    if (!this.bookingSummary) return;
    const { sport, venueName, bookingDate, startTime, endTime } = this.bookingSummary;
    const formattedDate = this.formatDate(bookingDate);
    this.bookingDetails = `${sport} at ${venueName} on ${formattedDate} from ${startTime} to ${endTime}`;
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year.slice(2)}`;
  }

  goToHome() {
    this.router.navigate(['/vision-badminton/Home']);
  }
}
