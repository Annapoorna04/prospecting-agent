import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SelectInterviewerComponent } from './select-interviewer.component';

describe('SelectInterviewerComponent', () => {
  let component: SelectInterviewerComponent;
  let fixture: ComponentFixture<SelectInterviewerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ SelectInterviewerComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SelectInterviewerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
