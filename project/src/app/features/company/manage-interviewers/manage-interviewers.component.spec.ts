import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ManageInterviewersComponent } from './manage-interviewers.component';

describe('ManageInterviewersComponent', () => {
  let component: ManageInterviewersComponent;
  let fixture: ComponentFixture<ManageInterviewersComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ManageInterviewersComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ManageInterviewersComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
