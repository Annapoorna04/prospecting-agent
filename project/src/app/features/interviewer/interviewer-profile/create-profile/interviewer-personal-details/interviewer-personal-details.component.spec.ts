import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InterviewerPersonalDetailsComponent } from './interviewer-personal-details.component';

describe('InterviewerPersonalDetailsComponent', () => {
  let component: InterviewerPersonalDetailsComponent;
  let fixture: ComponentFixture<InterviewerPersonalDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ InterviewerPersonalDetailsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InterviewerPersonalDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
