import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { HeaderComponent } from './shared/header/header.component';
import { FooterComponent } from './shared/footer/footer.component';
import { SlotBookingScreenComponent } from './slot-booking-screen/slot-booking-screen.component';
import { CancelBookingDialogComponent } from './cancel-booking-dialog/cancel-booking-dialog.component';
import { TitleComponent } from './shared/title/title.component';
import { MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { BookingDetailsComponent } from './booking-details/booking-details.component';
import { HttpClientModule } from '@angular/common/http';
import { PaymentSuccessComponent } from './payment-success/payment-success.component';
import { GameBookingsComponent } from './game-bookings/game-bookings.component';
import { FormsModule } from '@angular/forms';
import { ToastrModule } from 'ngx-toastr';
import { GameSlotDetailsComponent } from './game-slot-details/game-slot-details.component';
import { MatRippleModule } from '@angular/material/core';
import { MatTooltipModule } from '@angular/material/tooltip';
import { ConfirmationPopoverComponent } from './shared/confirmation-popover/confirmation-popover.component';
import { NgxUiLoaderModule, SPINNER } from 'ngx-ui-loader';
import { NgxUiLoaderHttpModule } from 'ngx-ui-loader';
import { HomeScreenComponent } from './home-screen/home-screen.component';
import { LoginComponent } from './login/login.component';
import { ReactiveFormsModule } from '@angular/forms';
import { CalendarModule } from 'primeng/calendar';
import { LogoutConfirmationDialogComponent } from './logout-confirmation-dialog/logout-confirmation-dialog.component';
import { SportSelectionDialogComponent } from './sport-selection-dialog/sport-selection-dialog.component';

@NgModule({
  declarations: [
    AppComponent,
    CancelBookingDialogComponent,
    PaymentSuccessComponent,
    GameBookingsComponent,
    GameSlotDetailsComponent,
    ConfirmationPopoverComponent,
    LoginComponent,
    LogoutConfirmationDialogComponent,
    SportSelectionDialogComponent
  ],
  imports: [
    BrowserModule,
    MatDialogModule,
    BrowserAnimationsModule,
    AppRoutingModule,
    HeaderComponent,
    FooterComponent,
    HomeScreenComponent,
    SlotBookingScreenComponent,
    BookingDetailsComponent,
    TitleComponent,
    HttpClientModule,
    FormsModule,
    ToastrModule.forRoot(),
    ReactiveFormsModule,
    MatButtonModule,
    MatRippleModule,
    MatTooltipModule,
    CalendarModule,    
    NgxUiLoaderModule.forRoot({
      fgsType: SPINNER.fadingCircle,
      fgsColor: '#EF2F50',
      fgsSize: 50,
      overlayColor: 'rgba(0,0,0,0.3)',
      hasProgressBar: false,
      pbThickness: 4,
      pbColor: '#EF2F50',
    }),
    NgxUiLoaderHttpModule.forRoot({
      showForeground: true,
      exclude: ['']
    }),
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
