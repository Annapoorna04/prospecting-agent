import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VerifyCandidateReferenceComponent } from './verify-reference.component';

describe('VerifyReferenceComponent', () => {
  let component: VerifyCandidateReferenceComponent;
  let fixture: ComponentFixture<VerifyCandidateReferenceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ VerifyCandidateReferenceComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VerifyCandidateReferenceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
