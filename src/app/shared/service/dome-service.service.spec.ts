import { TestBed } from '@angular/core/testing';

import { DomeServiceService } from './dome-service.service';

describe('DomeServiceService', () => {
  let service: DomeServiceService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DomeServiceService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
