import { ComponentFixture, TestBed } from '@angular/core/testing';

import { VerifyCandidateDocumentComponent } from './verify-document.component';

describe('VerifyDocumentComponent', () => {
  let component: VerifyCandidateDocumentComponent;
  let fixture: ComponentFixture<VerifyCandidateDocumentComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ VerifyCandidateDocumentComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(VerifyCandidateDocumentComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
