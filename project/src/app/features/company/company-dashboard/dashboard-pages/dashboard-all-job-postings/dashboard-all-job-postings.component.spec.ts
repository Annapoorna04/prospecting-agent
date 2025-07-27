import { ComponentFixture, TestBed } from '@angular/core/testing';

import { DashboardAllJobPostingsComponent } from './dashboard-all-job-postings.component';

describe('DashboardAllJobPostingsComponent', () => {
  let component: DashboardAllJobPostingsComponent;
  let fixture: ComponentFixture<DashboardAllJobPostingsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [DashboardAllJobPostingsComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(DashboardAllJobPostingsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
