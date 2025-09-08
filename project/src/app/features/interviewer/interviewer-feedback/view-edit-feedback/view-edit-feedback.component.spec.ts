import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewEditFeedbackComponent } from './view-edit-feedback.component';

describe('ViewEditFeedbackComponent', () => {
  let component: ViewEditFeedbackComponent;
  let fixture: ComponentFixture<ViewEditFeedbackComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ViewEditFeedbackComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ViewEditFeedbackComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
