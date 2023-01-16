import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InterviewerAccountVerificationComponent } from './interviewer-account-verification.component';

describe('InterviewerAccountVerificationComponent', () => {
  let component: InterviewerAccountVerificationComponent;
  let fixture: ComponentFixture<InterviewerAccountVerificationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ InterviewerAccountVerificationComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InterviewerAccountVerificationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
