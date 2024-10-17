import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SlotSelectionPopupComponent } from './slot-selection-popup.component';

describe('SlotSelectionPopupComponent', () => {
  let component: SlotSelectionPopupComponent;
  let fixture: ComponentFixture<SlotSelectionPopupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SlotSelectionPopupComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(SlotSelectionPopupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
