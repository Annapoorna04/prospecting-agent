import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CandidateAccountVerificationComponent } from './candidate-account-verification.component';

describe('CandidateAccountVerificationComponent', () => {
  let component: CandidateAccountVerificationComponent;
  let fixture: ComponentFixture<CandidateAccountVerificationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ CandidateAccountVerificationComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CandidateAccountVerificationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
