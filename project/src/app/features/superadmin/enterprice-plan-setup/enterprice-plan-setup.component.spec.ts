import { ComponentFixture, TestBed } from '@angular/core/testing';

import { EnterpricePlanSetupComponent } from './enterprice-plan-setup.component';

describe('EnterpricePlanSetupComponent', () => {
  let component: EnterpricePlanSetupComponent;
  let fixture: ComponentFixture<EnterpricePlanSetupComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [EnterpricePlanSetupComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(EnterpricePlanSetupComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
