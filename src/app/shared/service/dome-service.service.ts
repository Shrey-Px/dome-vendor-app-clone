import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { ToastrService } from 'ngx-toastr';

@Injectable({
  providedIn: 'root'
})
export class DomeServiceService {
  private apiUrl = 'https://dafloserver.com';
  private completeVenueDetails = new BehaviorSubject<any>(null);
  completeVenueDetails$ = this.completeVenueDetails.asObservable();
  public slotBookingFormData: any = null;
  private gameDetails = new BehaviorSubject<any>(null);
  gameDetails$ = this.gameDetails.asObservable();
  private gameSlotDataDetails = new BehaviorSubject<any>(null);
  gameSlotDataDetails$ = this.gameSlotDataDetails.asObservable();
  private allowed = false;
  venueId = '6952c1164b0c31653daf31ef';

  constructor(private http: HttpClient, private toastr: ToastrService) { }

  getVenueList(): any {
    return this.http.get<any>(`${this.apiUrl}/dome/stripe/venueList`, {} as any);
  }

  venueDetails(venueId: string): Observable<any> {
    const venueIdJson = { "venueId": venueId };
    return this.http.post(`${this.apiUrl}/dome/stripe/venueDetails`, venueIdJson);
  }

  setVenueDetails(data: any) {
    this.completeVenueDetails.next(data);
  }

  setGameSlotDataDetails(data: any) {
    this.gameSlotDataDetails.next(data);
  }

  setgameDetails(data: any) {
    this.gameDetails.next(data);
  }

  createBooking(bookingDetails: any): Observable<any> {
    return this.http.post(`${this.apiUrl}/dome/stripe/createNewBooking`, bookingDetails);
  }

  paymentIntent(bookingIds: any): Observable<any> {
    const bookingPayload = {
      'bookingIds': bookingIds,
      'environment': 'production'
    };
    return this.http.post(`${this.apiUrl}/dome/stripe/paymentIntent`, bookingPayload);
  }

  triggerEmailOtp(eMail: any): Observable<any> {
    const emailJson = {
      'email': eMail
    };
    return this.http.post(`${this.apiUrl}/dome/stripe/triggerEmailOTP`, emailJson);
  }


  validateEmailOtp(eMail: any, otpValue: any): Observable<any> {
    const json = {
      'email': eMail,
      'otp': otpValue
    };
    return this.http.post(`${this.apiUrl}/dome/stripe/validateEmailOTP`, json);
  }

  getAllEmailBookings(eMail: any): Observable<any> {
    const emailJson = {
      'email': eMail
    };
    return this.http.post(`${this.apiUrl}/dome/stripe/listBookingsByEmail`, emailJson);
  }

  cancelBooking(BookingID: any): Observable<any> {
    const bookingIdsJson = {
      'bookingId': BookingID,
      'environment': 'production'
    };
    return this.http.post(`${this.apiUrl}/dome/stripe/cancelBookingStatus`, bookingIdsJson);
  }

  getBookingDetails(venueId: any, filterDate: any, sportName: any): Observable<any> {
    const bookingDateJson = {
      'venueId': venueId,
      'filterDate': filterDate,
      'sportName': sportName
    };
    return this.http.post(`${this.apiUrl}/dome/stripe/venueDashboard`, bookingDateJson);
  }

  updateBooking(bookingId: any, fieldName: any) {
    const updateBookingJson = {
      "bookingId": bookingId,
      "fieldName": fieldName
    }
    return this.http.post(`${this.apiUrl}/dome/stripe/updateBookingSchedule`, updateBookingJson);
  }

  updatePaymentStatus(bookingId: string, paymentStatus: string): Observable<any> {
    const payload = {
      "bookingId": bookingId,
      "paymentStatus": paymentStatus
    };
    return this.http.post(`${this.apiUrl}/dome/stripe/updatePaymentStatus`, payload);
  }

  showSuccess(message: string) {
    this.toastr.success(message, 'Success', {
      timeOut: 2000,
      positionClass: 'toast-bottom-right',
      progressBar: true,
      progressAnimation: 'decreasing'
    });
  }

  showError(message: string) {
    this.toastr.error(message, 'Error', {
      timeOut: 2000,
      positionClass: 'toast-bottom-right',
      progressBar: true,
      progressAnimation: 'decreasing'
    });
  }

  showWarning(message: string) {
    this.toastr.warning(message, 'Warning', {
      timeOut: 2000,
      positionClass: 'toast-bottom-right',
      progressBar: true,
      progressAnimation: 'decreasing'
    });
  }
  allowAccess() {
    this.allowed = true;
  }

  canAccess(): boolean {
    return this.allowed;
  }

  reset() {
    this.allowed = false;
  }
}
