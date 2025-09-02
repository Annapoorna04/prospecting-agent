import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';

@Component({
  selector: 'hb-applied-candidate-details-page',
  templateUrl: './applied-candidate-details-page.component.html',
  styleUrls: ['./applied-candidate-details-page.component.scss']
})
export class AppliedCandidateDetailsPageComponent implements OnInit {
  candidateID: any;
  jobCode: any;

  constructor(private route: ActivatedRoute) {}

  ngOnInit(): void {
    console.log('AppliedCandidateDetailsPageComponent ngOnInit');
    
    this.route.paramMap.subscribe((params: any) => {
      console.log('Route params:', params);
      if (params.params) {
        this.candidateID = params.params.id;
        console.log('Set candidateID:', this.candidateID);
      }
    });

    // Read jobPosCode from query parameters
    this.route.queryParams.subscribe((params: any) => {
      console.log('Query params:', params);
      if (params.jobPosCode) {
        this.jobCode = params.jobPosCode;
        console.log('Set jobCode from jobPosCode:', this.jobCode);
      } else if (params.jobCode) {
        this.jobCode = params.jobCode;
        console.log('Set jobCode from jobCode:', this.jobCode);
      } else {
        console.log('No jobPosCode or jobCode found in query params');
      }
    });
  }
} 