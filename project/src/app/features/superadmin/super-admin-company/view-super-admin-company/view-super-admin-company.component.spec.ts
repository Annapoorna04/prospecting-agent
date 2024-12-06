import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ViewSuperAdminCompanyComponent } from './view-super-admin-company.component';

describe('ViewSuperAdminCompanyComponent', () => {
  let component: ViewSuperAdminCompanyComponent;
  let fixture: ComponentFixture<ViewSuperAdminCompanyComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ViewSuperAdminCompanyComponent]
    })
    .compileComponents();
    
    fixture = TestBed.createComponent(ViewSuperAdminCompanyComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
