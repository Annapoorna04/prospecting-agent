/* tslint:disable:no-unused-variable */

import { TestBed, async, inject } from '@angular/core/testing';
import { JobPostService } from './job-post.service';

describe('Service: JobPost', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [JobPostService]
    });
  });

  it('should ...', inject([JobPostService], (service: JobPostService) => {
    expect(service).toBeTruthy();
  }));
});
