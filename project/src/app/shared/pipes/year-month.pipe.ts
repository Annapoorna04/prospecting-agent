import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'yearsAndMonths'
})
export class YearsAndMonthsPipe implements PipeTransform {
  transform(value: number): string {
    const years = Math.floor(value);
    const months = Math.round((value - years) * 12);

    if (years === 0 && months === 0) {
      return '0 month';
    } else if (years === 0 && months === 1) {
      return '1 month';
    } else if (years === 0) {
      return `${months} months`;
    } else if (years === 1 && months === 0) {
      return '1 year';
    } else if (years === 1 && months === 1) {
      return '1 year, 1 month';
    } else if (years === 1) {
      return `1 year, ${months} months`;
    } else if (months === 0) {
      return `${years} yrs`;
    } else if (months === 1) {
      return `${years} yrs, 1 month`;
    } else {
      return `${years} yrs, ${months} months`;
    }
  }
}
