import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddPlanConfigComponent } from './add-plan-config.component';

describe('AddPlanConfigComponent', () => {
  let component: AddPlanConfigComponent;
  let fixture: ComponentFixture<AddPlanConfigComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddPlanConfigComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AddPlanConfigComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
