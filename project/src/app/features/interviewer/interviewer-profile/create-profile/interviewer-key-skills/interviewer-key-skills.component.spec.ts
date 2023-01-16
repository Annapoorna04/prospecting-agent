import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InterviewerKeySkillsComponent } from './interviewer-key-skills.component';

describe('InterviewerKeySkillsComponent', () => {
  let component: InterviewerKeySkillsComponent;
  let fixture: ComponentFixture<InterviewerKeySkillsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ InterviewerKeySkillsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InterviewerKeySkillsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
