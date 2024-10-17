import { ComponentFixture, TestBed } from '@angular/core/testing';

import { WeeklyHoursComponent } from './weekly-hours.component';

describe('WeeklyHoursComponent', () => {
  let component: WeeklyHoursComponent;
  let fixture: ComponentFixture<WeeklyHoursComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WeeklyHoursComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(WeeklyHoursComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
