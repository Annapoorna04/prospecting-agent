import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InterviewsUpcomingInterviewsComponent } from './interviews-upcoming-interviews.component';

describe('InterviewsUpcomingInterviewsComponent', () => {
  let component: InterviewsUpcomingInterviewsComponent;
  let fixture: ComponentFixture<InterviewsUpcomingInterviewsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [InterviewsUpcomingInterviewsComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(InterviewsUpcomingInterviewsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
