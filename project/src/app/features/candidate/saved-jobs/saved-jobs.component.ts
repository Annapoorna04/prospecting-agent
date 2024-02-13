import { Component, Input } from '@angular/core';
import { SearchJobResponse } from '../candidate';

@Component({
  selector: 'hb-saved-jobs',
  templateUrl: './saved-jobs.component.html',
  styleUrl: './saved-jobs.component.scss'
})
export class SavedJobsComponent {
  @Input() savedJob!:SearchJobResponse;
}
