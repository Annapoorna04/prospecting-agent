import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VirtualInterviewLoginComponent } from './virtual-interview-login.component';

describe('VirtualInterviewLoginComponent', () => {
  let component: VirtualInterviewLoginComponent;
  let fixture: ComponentFixture<VirtualInterviewLoginComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [VirtualInterviewLoginComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(VirtualInterviewLoginComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
