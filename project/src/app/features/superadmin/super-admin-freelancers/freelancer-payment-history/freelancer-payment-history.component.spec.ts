import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FreelancerPaymentHistoryComponent } from './freelancer-payment-history.component';

describe('FreelancerPaymentHistoryComponent', () => {
  let component: FreelancerPaymentHistoryComponent;
  let fixture: ComponentFixture<FreelancerPaymentHistoryComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [FreelancerPaymentHistoryComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(FreelancerPaymentHistoryComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
