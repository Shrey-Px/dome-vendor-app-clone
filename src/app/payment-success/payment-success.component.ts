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

  constructor(private router: Router) {
  }

  ngOnInit(): void { }

  goToHome() {
    this.router.navigate(['/vision-badminton/Home']);
  }
}
