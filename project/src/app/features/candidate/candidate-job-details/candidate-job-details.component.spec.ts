import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CandidateJobDetailsComponent } from './candidate-job-details.component';

describe('CandidateJobDetailsComponent', () => {
  let component: CandidateJobDetailsComponent;
  let fixture: ComponentFixture<CandidateJobDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CandidateJobDetailsComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(CandidateJobDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
