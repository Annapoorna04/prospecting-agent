import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ScheduleInterViewTZV02Component } from './schedule-inter-view-tzv02.component';

describe('ScheduleInterViewTZV02Component', () => {
  let component: ScheduleInterViewTZV02Component;
  let fixture: ComponentFixture<ScheduleInterViewTZV02Component>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ScheduleInterViewTZV02Component]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ScheduleInterViewTZV02Component);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
