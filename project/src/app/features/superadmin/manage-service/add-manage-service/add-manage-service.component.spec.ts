import { ComponentFixture, TestBed } from '@angular/core/testing';

import { AddManageServiceComponent } from './add-manage-service.component';

describe('AddManageServiceComponent', () => {
  let component: AddManageServiceComponent;
  let fixture: ComponentFixture<AddManageServiceComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddManageServiceComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(AddManageServiceComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
