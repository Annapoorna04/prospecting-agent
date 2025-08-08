import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ScheduleInterViewTZV2Component } from './schedule-inter-view-tz-v2.component';

describe('ScheduleInterViewTZV2Component', () => {
  let component: ScheduleInterViewTZV2Component;
  let fixture: ComponentFixture<ScheduleInterViewTZV2Component>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ScheduleInterViewTZV2Component]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ScheduleInterViewTZV2Component);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
