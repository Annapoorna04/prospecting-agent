import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReferenceVerificationComponent } from './verify-reference.component';

describe('VerifyReferenceComponent', () => {
  let component: ReferenceVerificationComponent;
  let fixture: ComponentFixture<ReferenceVerificationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ReferenceVerificationComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ReferenceVerificationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
