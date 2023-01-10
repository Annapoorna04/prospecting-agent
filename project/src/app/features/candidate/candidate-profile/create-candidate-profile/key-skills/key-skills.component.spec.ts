import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CandidateKeySkillsComponent } from './key-skills.component';

describe('KeySkillsComponent', () => {
  let component: CandidateKeySkillsComponent;
  let fixture: ComponentFixture<CandidateKeySkillsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ CandidateKeySkillsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CandidateKeySkillsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
