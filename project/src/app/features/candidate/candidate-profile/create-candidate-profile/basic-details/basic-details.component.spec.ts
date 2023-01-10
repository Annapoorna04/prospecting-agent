import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CandidateBasicDetailsComponent } from './basic-details.component';

describe('BasicDetailsComponent', () => {
  let component: CandidateBasicDetailsComponent;
  let fixture: ComponentFixture<CandidateBasicDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ CandidateBasicDetailsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CandidateBasicDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
