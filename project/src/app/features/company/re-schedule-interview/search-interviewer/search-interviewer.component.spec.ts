import { ComponentFixture, TestBed } from '@angular/core/testing';

import { SearchInterviewerComponent } from './search-interviewer.component';

describe('SearchInterviewerComponent', () => {
  let component: SearchInterviewerComponent;
  let fixture: ComponentFixture<SearchInterviewerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      declarations: [ SearchInterviewerComponent ]
    })
    .compileComponents();

    fixture = TestBed.createComponent(SearchInterviewerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
