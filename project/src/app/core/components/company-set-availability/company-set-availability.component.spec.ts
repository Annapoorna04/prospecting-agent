import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CompanySetAvailabilityComponent } from './company-set-availability.component';

describe('CompanySetAvailabilityComponent', () => {
  let component: CompanySetAvailabilityComponent;
  let fixture: ComponentFixture<CompanySetAvailabilityComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompanySetAvailabilityComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(CompanySetAvailabilityComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
