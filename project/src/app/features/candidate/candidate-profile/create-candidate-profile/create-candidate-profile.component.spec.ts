import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CreateCandidateProfileComponent } from './create-candidate-profile.component';

describe('CreateCandidateProfileComponent', () => {
  let component: CreateCandidateProfileComponent;
  let fixture: ComponentFixture<CreateCandidateProfileComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ CreateCandidateProfileComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CreateCandidateProfileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
