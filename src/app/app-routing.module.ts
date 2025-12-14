import { inject, NgModule } from '@angular/core';
import { CanActivateFn, Router, RouterModule, Routes } from '@angular/router';
import { BookingDetailsComponent } from './booking-details/booking-details.component';
import { SlotBookingScreenComponent } from './slot-booking-screen/slot-booking-screen.component';
import { PaymentSuccessComponent } from './payment-success/payment-success.component';
import { GameBookingsComponent } from './game-bookings/game-bookings.component';
import { GameSlotDetailsComponent } from './game-slot-details/game-slot-details.component';
import { DomeServiceService } from './shared/service/dome-service.service';
import { HomeScreenComponent } from './home-screen/home-screen.component';
const redirectToHome: CanActivateFn = () => {
  const router = inject(Router);
  const domeService = inject(DomeServiceService);
  if (domeService.canAccess()) {
    return true;
  }
  return router.parseUrl('/');
}
const routes: Routes = [
  { path: 'vision-badminton/Home', component: HomeScreenComponent },
  {
    path: 'vision-badminton',
    children: [
      { path: 'dashboard', component: GameSlotDetailsComponent },
      {
        path: 'completeYourBooking', component: BookingDetailsComponent,
      },
      { path: 'slotbooking', component: SlotBookingScreenComponent },
      {
        path: 'paymentSuccess', component: PaymentSuccessComponent,
      },
      {
        path: 'cancelbookings', component: GameBookingsComponent,
        canActivate: [redirectToHome]
      }
    ],
  },
  { path: '', redirectTo: 'vision-badminton/Home', pathMatch: 'full' },
  { path: '**', redirectTo: 'vision-badminton/Home' }
];
@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
