import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SlotBookingScreenComponent } from './slot-booking-screen.component';

describe('SlotBookingScreenComponent', () => {
  let component: SlotBookingScreenComponent;
  let fixture: ComponentFixture<SlotBookingScreenComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [SlotBookingScreenComponent]
    });
    fixture = TestBed.createComponent(SlotBookingScreenComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
