import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DashboardJobPostingsComponent } from './dashboard-job-postings.component';

describe('DashboardJobPostingsComponent', () => {
  let component: DashboardJobPostingsComponent;
  let fixture: ComponentFixture<DashboardJobPostingsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DashboardJobPostingsComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(DashboardJobPostingsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
