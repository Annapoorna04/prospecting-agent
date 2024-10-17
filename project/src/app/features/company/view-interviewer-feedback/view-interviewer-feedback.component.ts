import { Component } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, map } from 'rxjs';

@Component({
  selector: 'hb-view-interviewer-feedback',
  templateUrl: './view-interviewer-feedback.component.html',
  styleUrl: './view-interviewer-feedback.component.scss'
})
export class ViewInterviewerFeedbackComponent {

  feedbackType: string = '';
  state$: Observable<object> = new Observable();
  feedbackDetails: any;
  constructor(
    private router: Router,
    private route: ActivatedRoute
  ) {
    this.feedbackDetails = this.router?.getCurrentNavigation()?.extras.state
  }

  ngOnInit() {
    this.feedbackType = this.route.snapshot.url[1].path
    this.state$ = this.route.paramMap
      .pipe(map(() => window.history.state))      
  }

  onBack(){
    window.history.back();
  }

}
