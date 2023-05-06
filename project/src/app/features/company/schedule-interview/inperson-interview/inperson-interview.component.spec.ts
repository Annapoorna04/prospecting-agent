import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InpersonInterviewComponent } from './inperson-interview.component';

describe('InpersonInterviewComponent', () => {
  let component: InpersonInterviewComponent;
  let fixture: ComponentFixture<InpersonInterviewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ InpersonInterviewComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InpersonInterviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
