import { ComponentFixture, TestBed } from '@angular/core/testing';

import { BotInterviewComponent } from './bot-interview.component';

describe('BotInterviewComponent', () => {
  let component: BotInterviewComponent;
  let fixture: ComponentFixture<BotInterviewComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [BotInterviewComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(BotInterviewComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
