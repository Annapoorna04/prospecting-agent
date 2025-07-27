import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PendingProfileInformationComponent } from './pending-profile-information.component';

describe('PendingProfileInformationComponent', () => {
  let component: PendingProfileInformationComponent;
  let fixture: ComponentFixture<PendingProfileInformationComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [PendingProfileInformationComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(PendingProfileInformationComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
