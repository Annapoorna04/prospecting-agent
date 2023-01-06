import { ComponentFixture, TestBed } from '@angular/core/testing';

import { CompanyBasicDetailsComponent } from './basic-details.component';

describe('BasicDetailsComponent', () => {
  let component: CompanyBasicDetailsComponent;
  let fixture: ComponentFixture<CompanyBasicDetailsComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ CompanyBasicDetailsComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(CompanyBasicDetailsComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
