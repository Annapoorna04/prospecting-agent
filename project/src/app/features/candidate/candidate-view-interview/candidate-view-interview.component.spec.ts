import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CandidateViewInterviewComponent } from './candidate-view-interview.component';

describe('CandidateViewInterviewComponent', () => {
  let component: CandidateViewInterviewComponent;
  let fixture: ComponentFixture<CandidateViewInterviewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [CandidateViewInterviewComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(CandidateViewInterviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

