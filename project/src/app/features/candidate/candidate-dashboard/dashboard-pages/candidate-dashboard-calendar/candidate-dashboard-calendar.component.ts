import { Component, Input, OnInit } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'hb-candidate-dashboard-calendar',
  templateUrl: './candidate-dashboard-calendar.component.html',
  styleUrl: './candidate-dashboard-calendar.component.scss'
})
export class CandidateDashboardCalendarComponent implements OnInit {
  @Input() selectedDateCalendar: Date = new Date();
  @Input() displayedMonth: number = this.selectedDateCalendar.getMonth();
  @Input() displayedYear: number = this.selectedDateCalendar.getFullYear();
  @Input() candidateAvailability: any;
  @Input() filterCandidateAvailability: any;
  @Input() availabilityDates: string[] = [];
  @Input() scheduleDates: string[] = [];

  constructor(private router: Router) {}

  ngOnInit(): void {
    // Component initialization logic can be added here if needed
  }

  onChangeEndDate(e: any) {
    let dateFullYear = new Date(e).getFullYear();
    let dateFullMonth = new Date(e).getMonth() + 1;
    this.router.navigateByUrl(`jobseeker/set-availability?type=calendar&month=${dateFullMonth}&year=${dateFullYear}`)
  }

  onMonthChange(event: any) {
    this.displayedMonth = event.month;
    this.displayedYear = event.year;
    // Emit event to parent component to handle month change
    // This will be handled by the parent component
  }

  highlightDates() {
    if (typeof document !== 'undefined') {
      const allDates = document.querySelectorAll('.p-datepicker td span:not(.p-datepicker-other-month)');
      allDates.forEach(dateElement => {
        const dateString = dateElement?.textContent?.trim();
        if (dateString) {
          const day = parseInt(dateString, 10);

          const cellDate = new Date(this.displayedYear, this.displayedMonth - 1, day);
          const formattedDate = this.formatDate(cellDate);

          dateElement.classList.remove('available-date', 'scheduled-date', 'not-available-date');
          if (this.availabilityDates.includes(formattedDate)) {
            dateElement.classList.add('available-date');
          } else if (this.scheduleDates.includes(formattedDate)) {
            dateElement.classList.add('scheduled-date');
          }
        }
      });
    }
  }

  formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = ('0' + (date.getMonth() + 1)).slice(-2);
    const day = ('0' + date.getDate()).slice(-2);
    return `${year}-${month}-${day}`;
  }

  getDateClass(date: Date): string {
    const formattedDate = this.formatDate(date);
    if (this.availabilityDates.includes(formattedDate)) {
      return 'available-date';
    } else if (this.scheduleDates.includes(formattedDate)) {
      return 'scheduled-date';
    }
    return '';
  }
}
