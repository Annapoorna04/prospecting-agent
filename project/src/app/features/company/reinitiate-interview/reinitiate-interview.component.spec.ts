import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ReinitiateInterviewComponent } from './reinitiate-interview.component';

describe('ReinitiateInterviewComponent', () => {
  let component: ReinitiateInterviewComponent;
  let fixture: ComponentFixture<ReinitiateInterviewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ReinitiateInterviewComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ReinitiateInterviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
