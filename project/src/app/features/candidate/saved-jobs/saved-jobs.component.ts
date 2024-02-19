import { Component, Input, OnInit } from '@angular/core';
import { SearchJobResponse } from '../candidate';

@Component({
  selector: 'hb-saved-jobs',
  templateUrl: './saved-jobs.component.html',
  styleUrl: './saved-jobs.component.scss'
})
export class SavedJobsComponent implements OnInit {
  @Input() savedJob!: SearchJobResponse;
  ngOnInit(): void {
    console.log('this.savedJob', this.savedJob);
  }
}
