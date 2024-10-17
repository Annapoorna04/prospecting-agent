import { Pipe, PipeTransform } from '@angular/core';
import { IJobPostNewResponse } from '../models/job-post.model';

@Pipe({
  name: 'search',
  pure: false,
})
export class SearchPipe implements PipeTransform {
  transform(
    jobData: IJobPostNewResponse[],
    query: string
  ): IJobPostNewResponse[] {
    if (!jobData || !query) {
      return jobData;
    }

    const searchedQuery = query.replace(/[^A-Z0-9]/gi, '').toLowerCase();

    return jobData.filter((data) => {
      const companyID = String(data.companyID);
      const jobCode = String(data.jobCode);

      const title = data.title
        ? data.title.replace(/[^A-Z0-9]/gi, '').toLowerCase()
        : '';
      const hiringManagerID = String(data.hiringManagerID);
      const hiringManagerFullName = data.hiringManagerFullName
        ? data.hiringManagerFullName.replace(/[^A-Z0-9]/gi, '').toLowerCase()
        : '';
      const candidateInPipeline = String(data.candidateInPipeline);
      const daysOpened = String(data.daysOpened);
      const candidatesInterviewed = String(data.candidatesInterviewed);
      const jobPostLocations = data.jobPostLocations
        ? data.jobPostLocations.replace(/[^A-Z0-9]/gi, '').toLowerCase()
        : '';
      const status = data.status
        ? data.status.replace(/[^A-Z0-9]/gi, '').toLowerCase()
        : '';

      // Check if any field contains the searched query
      return (
        companyID.includes(searchedQuery) ||
        jobCode.includes(searchedQuery) ||
        title.includes(searchedQuery) ||
        hiringManagerID.includes(searchedQuery) ||
        hiringManagerFullName.includes(searchedQuery) ||
        candidateInPipeline.includes(searchedQuery) ||
        daysOpened.includes(searchedQuery) ||
        candidatesInterviewed.includes(searchedQuery) ||
        jobPostLocations.includes(searchedQuery) ||
        status.includes(searchedQuery)
      );
    });
  }
}
