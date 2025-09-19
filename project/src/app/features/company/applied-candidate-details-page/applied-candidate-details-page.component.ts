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
    
    this.route.paramMap.subscribe((params: any) => {
      if (params.params) {
        this.candidateID = params.params.id;
      }
    });

    // Read jobCode from query parameters
    this.route.queryParams.subscribe((params: any) => {
      if (params.jobCode) {
        this.jobCode = params.jobCode;
      } else if (params.jobPosCode) {
        this.jobCode = params.jobPosCode;
      }
    });
  }
} 