import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CandidateEmploymentDetailsComponent } from './employment-details.component';

describe('EmploymentDetailsComponent', () => {
  let component: CandidateEmploymentDetailsComponent;
  let fixture: ComponentFixture<CandidateEmploymentDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ CandidateEmploymentDetailsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CandidateEmploymentDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
