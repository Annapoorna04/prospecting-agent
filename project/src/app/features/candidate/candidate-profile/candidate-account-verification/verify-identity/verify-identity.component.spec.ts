import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VerifyCandidateIdentityComponent } from './verify-identity.component';

describe('VerifyIdentityComponent', () => {
  let component: VerifyCandidateIdentityComponent;
  let fixture: ComponentFixture<VerifyCandidateIdentityComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ VerifyCandidateIdentityComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VerifyCandidateIdentityComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
