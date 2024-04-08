import { Component, OnInit } from '@angular/core';
import { InterviewerService } from '../interviewer.service';

@Component({
  selector: 'hb-interviewer-dashboard',
  templateUrl: './interviewer-dashboard.component.html',
  styleUrl: './interviewer-dashboard.component.scss'
})
export class InterviewerDashboardComponent implements OnInit {
  constructor(private interviewerService: InterviewerService) {

  }
  ngOnInit(): void {
    
  }

}
