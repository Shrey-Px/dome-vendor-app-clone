import { inject, NgModule } from '@angular/core';
import { CanActivateFn, Router, RouterModule, Routes } from '@angular/router';
import { BookingDetailsComponent } from './booking-details/booking-details.component';
import { SlotBookingScreenComponent } from './slot-booking-screen/slot-booking-screen.component';
import { PaymentSuccessComponent } from './payment-success/payment-success.component';
import { GameBookingsComponent } from './game-bookings/game-bookings.component';
import { GameSlotDetailsComponent } from './game-slot-details/game-slot-details.component';
import { DomeServiceService } from './shared/service/dome-service.service';
import { HomeScreenComponent } from './home-screen/home-screen.component';
import { LoginComponent } from './login/login.component';
import { authGuard } from './auth.guard';
const redirectToHome: CanActivateFn = () => {
  const router = inject(Router);
  const domeService = inject(DomeServiceService);
  if (domeService.canAccess()) {
    return true;
  }
  return router.parseUrl('/');
}

const routes: Routes = [
  { path: 'vision-badminton/login', component: LoginComponent },
  { path: 'vision-badminton/Home', component: HomeScreenComponent, canActivate: [authGuard] },
  {
    path: 'vision-badminton',
    children: [
      { path: 'dashboard', component: GameSlotDetailsComponent, canActivate: [authGuard] },
      {
        path: 'completeYourBooking', component: BookingDetailsComponent, canActivate: [authGuard]
      },
      { path: 'slotbooking', component: SlotBookingScreenComponent, canActivate: [authGuard] },
      {
        path: 'paymentSuccess', component: PaymentSuccessComponent, canActivate: [authGuard]
      },
      {
        path: 'cancelbookings', component: GameBookingsComponent,
        canActivate: [authGuard, redirectToHome]
      }
    ],
  },
  { path: '', redirectTo: 'vision-badminton/login', pathMatch: 'full' },
  { path: '**', redirectTo: 'vision-badminton/login' }
];
@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
