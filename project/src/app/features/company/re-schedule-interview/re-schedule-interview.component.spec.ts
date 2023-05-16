import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReScheduleInterviewComponent } from './re-schedule-interview.component';


describe('ReScheduleInterviewComponent', () => {
  let component: ReScheduleInterviewComponent;
  let fixture: ComponentFixture<ReScheduleInterviewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ReScheduleInterviewComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ReScheduleInterviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
