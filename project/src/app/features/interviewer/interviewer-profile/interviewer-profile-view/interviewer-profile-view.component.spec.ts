import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewInterviewerProfileComponent } from './interviewer-profile-view.component';

describe('InterviewerProfileViewComponent', () => {
  let component: ViewInterviewerProfileComponent;
  let fixture: ComponentFixture<ViewInterviewerProfileComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ViewInterviewerProfileComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ViewInterviewerProfileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
