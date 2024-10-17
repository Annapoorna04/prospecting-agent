import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewCandidateFeedbackComponent } from './view-candidate-feedback.component';

describe('ViewCandidateFeedbackComponent', () => {
  let component: ViewCandidateFeedbackComponent;
  let fixture: ComponentFixture<ViewCandidateFeedbackComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ViewCandidateFeedbackComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ViewCandidateFeedbackComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
