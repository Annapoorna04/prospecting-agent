import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ManageInterviewsComponent } from './manage-interviews.component';

describe('ManageInterviewsComponent', () => {
  let component: ManageInterviewsComponent;
  let fixture: ComponentFixture<ManageInterviewsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ ManageInterviewsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ManageInterviewsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
