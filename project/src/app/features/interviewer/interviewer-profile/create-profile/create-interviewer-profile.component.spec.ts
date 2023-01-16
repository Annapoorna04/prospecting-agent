import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CreateInterviewerProfileComponent } from './create-interviewer-profile.component';

describe('CreateInterviewerProfileComponent', () => {
  let component: CreateInterviewerProfileComponent;
  let fixture: ComponentFixture<CreateInterviewerProfileComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ CreateInterviewerProfileComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CreateInterviewerProfileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
