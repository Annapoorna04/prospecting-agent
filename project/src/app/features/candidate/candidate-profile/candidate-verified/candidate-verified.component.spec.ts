import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CandidateVerifiedComponent } from './candidate-verified.component';

describe('CandidateVerifiedComponent', () => {
  let component: CandidateVerifiedComponent;
  let fixture: ComponentFixture<CandidateVerifiedComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ CandidateVerifiedComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CandidateVerifiedComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
