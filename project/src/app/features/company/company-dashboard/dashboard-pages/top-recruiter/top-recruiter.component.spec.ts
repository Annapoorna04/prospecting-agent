import { ComponentFixture, TestBed } from '@angular/core/testing';

import { TopRecruiterComponent } from './top-recruiter.component';

describe('TopRecruiterComponent', () => {
  let component: TopRecruiterComponent;
  let fixture: ComponentFixture<TopRecruiterComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [TopRecruiterComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(TopRecruiterComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
