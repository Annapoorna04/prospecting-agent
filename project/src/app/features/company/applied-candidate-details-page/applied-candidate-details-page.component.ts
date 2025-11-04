import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'hb-applied-candidate-details-page',
  templateUrl: './applied-candidate-details-page.component.html',
  styleUrls: ['./applied-candidate-details-page.component.scss']
})
export class AppliedCandidateDetailsPageComponent implements OnInit {
  candidateID: any;
  jobCode: any;

  constructor(private route: ActivatedRoute, private router: Router) {}

  ngOnInit(): void {
    let interviewScheduleID: any;
    
    // Get candidate ID from route params
    this.route.paramMap.subscribe((params: any) => {
      if (params.params) {
        this.candidateID = params.params.id;
      }
    });

    // Read query parameters
    this.route.queryParams.subscribe((params: any) => {
      if (params.jobCode) {
        this.jobCode = params.jobCode;
      } else if (params.jobPosCode) {
        this.jobCode = params.jobPosCode;
      }
      
      if (params.interviewScheduleID !== undefined) {
        interviewScheduleID = params.interviewScheduleID;
      }
      
      // Once we have all the necessary data, redirect to view-interview with source parameter
      if (interviewScheduleID !== undefined) {
        // Build query params object
        const queryParams: any = { 
          source: 'jobseekers-applied'
        };
        
        // Add candidateID if available (needed when interviewScheduleID is 0)
        if (this.candidateID) {
          queryParams.candidateID = this.candidateID;
        }
        
        // Add jobCode if available (needed when interviewScheduleID is 0)
        if (this.jobCode) {
          queryParams.jobCode = this.jobCode;
        }
        
        this.router.navigate(['/company/view-interview', interviewScheduleID], {
          queryParams: queryParams
        });
      }
    });
  }
} 