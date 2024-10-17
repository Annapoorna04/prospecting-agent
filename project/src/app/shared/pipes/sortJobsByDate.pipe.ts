import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'sortJobsByDate'
})
export class SortJobsByDatePipe implements PipeTransform {
  transform(jobs: any[], sortOrder: string = 'Newest'): any[] {
    const direction = sortOrder === 'Newest' ? 1 : -1;
    return jobs.sort((a, b) => {
      return direction * (new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime());
    });
  }
}
