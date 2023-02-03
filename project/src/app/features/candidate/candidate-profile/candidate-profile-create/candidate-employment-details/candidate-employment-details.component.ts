import { Component } from '@angular/core';

@Component({
  selector: 'hb-candidate-employment-details',
  templateUrl: './candidate-employment-details.component.html',
  styleUrls: ['./candidate-employment-details.component.scss']
})
export class CandidateEmploymentDetailsComponent {
  startdate: Date | undefined;
  enddate: Date | undefined;
}
