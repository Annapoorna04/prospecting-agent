import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InterviewerBasicDetailsComponent } from './interviewer-basic-details.component';

describe('InterviewerBasicDetailsComponent', () => {
  let component: InterviewerBasicDetailsComponent;
  let fixture: ComponentFixture<InterviewerBasicDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ InterviewerBasicDetailsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InterviewerBasicDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
