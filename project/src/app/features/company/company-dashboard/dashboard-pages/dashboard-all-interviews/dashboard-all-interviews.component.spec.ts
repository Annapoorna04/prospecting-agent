import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DashboardAllInterviewsComponent } from './dashboard-all-interviews.component';

describe('DashboardAllInterviewsComponent', () => {
  let component: DashboardAllInterviewsComponent;
  let fixture: ComponentFixture<DashboardAllInterviewsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DashboardAllInterviewsComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(DashboardAllInterviewsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
