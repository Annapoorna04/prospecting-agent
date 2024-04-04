import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CandidateSetAvailabilityComponent } from './candidate-set-availability.component';

describe('CandidateSetAvailabilityComponent', () => {
  let component: CandidateSetAvailabilityComponent;
  let fixture: ComponentFixture<CandidateSetAvailabilityComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CandidateSetAvailabilityComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(CandidateSetAvailabilityComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
