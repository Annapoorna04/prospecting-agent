import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SelectCandidateComponent } from './select-candidate.component';

describe('SelectCandidateComponent', () => {
  let component: SelectCandidateComponent;
  let fixture: ComponentFixture<SelectCandidateComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ SelectCandidateComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SelectCandidateComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
