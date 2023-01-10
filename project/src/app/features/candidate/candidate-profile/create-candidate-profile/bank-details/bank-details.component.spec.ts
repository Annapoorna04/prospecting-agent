import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CandidateBankDetailsComponent } from './bank-details.component';

describe('BankDetailsComponent', () => {
  let component: CandidateBankDetailsComponent;
  let fixture: ComponentFixture<CandidateBankDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ CandidateBankDetailsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CandidateBankDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
