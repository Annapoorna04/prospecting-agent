import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InterviewerBankDetailsComponent } from './interviewer-bank-details.component';

describe('InterviewerBankDetailsComponent', () => {
  let component: InterviewerBankDetailsComponent;
  let fixture: ComponentFixture<InterviewerBankDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ InterviewerBankDetailsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InterviewerBankDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
