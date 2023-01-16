import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InterviewerInterviewPreferenceComponent } from './interviewer-interview-preference.component';

describe('InterviewerInterviewPreferenceComponent', () => {
  let component: InterviewerInterviewPreferenceComponent;
  let fixture: ComponentFixture<InterviewerInterviewPreferenceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ InterviewerInterviewPreferenceComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InterviewerInterviewPreferenceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
