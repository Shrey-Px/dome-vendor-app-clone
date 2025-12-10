import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GameBookingsComponent } from './game-bookings.component';

describe('GameBookingsComponent', () => {
  let component: GameBookingsComponent;
  let fixture: ComponentFixture<GameBookingsComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [GameBookingsComponent]
    });
    fixture = TestBed.createComponent(GameBookingsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
