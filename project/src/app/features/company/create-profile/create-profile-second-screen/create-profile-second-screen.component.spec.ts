import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CreateProfileSecondScreenComponent } from './create-profile-second-screen.component';

describe('CreateProfileSecondScreenComponent', () => {
  let component: CreateProfileSecondScreenComponent;
  let fixture: ComponentFixture<CreateProfileSecondScreenComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ CreateProfileSecondScreenComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CreateProfileSecondScreenComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
