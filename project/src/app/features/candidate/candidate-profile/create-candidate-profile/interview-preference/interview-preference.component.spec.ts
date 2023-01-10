import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CandidateInterviewPreferenceComponent } from './interview-preference.component';

describe('InterviewPreferenceComponent', () => {
  let component: CandidateInterviewPreferenceComponent;
  let fixture: ComponentFixture<CandidateInterviewPreferenceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ CandidateInterviewPreferenceComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CandidateInterviewPreferenceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
