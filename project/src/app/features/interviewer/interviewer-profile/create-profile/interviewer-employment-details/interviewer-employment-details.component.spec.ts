import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InterviewerEmploymentDetailsComponent } from './interviewer-employment-details.component';

describe('InterviewerEmploymentDetailsComponent', () => {
  let component: InterviewerEmploymentDetailsComponent;
  let fixture: ComponentFixture<InterviewerEmploymentDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ InterviewerEmploymentDetailsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InterviewerEmploymentDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
