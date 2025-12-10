import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GameSlotDetailsComponent } from './game-slot-details.component';

describe('GameSlotDetailsComponent', () => {
  let component: GameSlotDetailsComponent;
  let fixture: ComponentFixture<GameSlotDetailsComponent>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      declarations: [GameSlotDetailsComponent]
    });
    fixture = TestBed.createComponent(GameSlotDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
