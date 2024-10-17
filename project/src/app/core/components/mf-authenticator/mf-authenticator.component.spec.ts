import { ComponentFixture, TestBed } from '@angular/core/testing';

import { MfAuthenticatorComponent } from './mf-authenticator.component';

describe('MfAuthenticatorComponent', () => {
  let component: MfAuthenticatorComponent;
  let fixture: ComponentFixture<MfAuthenticatorComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [MfAuthenticatorComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(MfAuthenticatorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
