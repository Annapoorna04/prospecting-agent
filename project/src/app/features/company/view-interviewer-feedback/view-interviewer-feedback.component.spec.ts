import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewInterviewerFeedbackComponent } from './view-interviewer-feedback.component';

describe('ViewInterviewerFeedbackComponent', () => {
  let component: ViewInterviewerFeedbackComponent;
  let fixture: ComponentFixture<ViewInterviewerFeedbackComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewInterviewerFeedbackComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ViewInterviewerFeedbackComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
