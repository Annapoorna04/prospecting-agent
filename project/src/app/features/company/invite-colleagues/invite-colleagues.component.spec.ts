import { ComponentFixture, TestBed } from '@angular/core/testing';

import { InviteColleaguesComponent } from './invite-colleagues.component';

describe('InviteColleaguesComponent', () => {
  let component: InviteColleaguesComponent;
  let fixture: ComponentFixture<InviteColleaguesComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ InviteColleaguesComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(InviteColleaguesComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
