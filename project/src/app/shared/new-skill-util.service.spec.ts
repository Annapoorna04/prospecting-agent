import { TestBed } from '@angular/core/testing';

import { NewSkillUtilService } from './new-skill-util.service';

describe('NewSkillUtilService', () => {
  let service: NewSkillUtilService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(NewSkillUtilService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
