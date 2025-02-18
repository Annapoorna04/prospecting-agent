import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddEnterpricePlanComponent } from './add-enterprice-plan.component';

describe('AddEnterpricePlanComponent', () => {
  let component: AddEnterpricePlanComponent;
  let fixture: ComponentFixture<AddEnterpricePlanComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddEnterpricePlanComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AddEnterpricePlanComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
