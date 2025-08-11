import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'hb-interviewer-shell',
  templateUrl: './interviewer.component.html',
  styleUrls: ['./interviewer.component.scss']
})
export class InterviewerComponent implements OnInit {
  hideHeader = false;

  constructor(private router: Router, private route: ActivatedRoute) {}

  ngOnInit(): void {
    this.router.events.subscribe(() => {
      let r = this.route;
      while (r.firstChild) r = r.firstChild;
      this.hideHeader = !!r.snapshot.data?.['hideHeader'];
    });
  }
}

