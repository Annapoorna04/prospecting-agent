import { Component } from '@angular/core';

@Component({
  selector: 'hb-interviewer-employment-details',
  templateUrl: './interviewer-employment-details.component.html',
  styleUrls: ['./interviewer-employment-details.component.scss']
})
export class InterviewerEmploymentDetailsComponent {
  startdate: Date | undefined;
  enddate: Date | undefined;
}
