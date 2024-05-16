import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';
import { MessageService } from 'primeng/api';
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
    private route: ActivatedRoute,
    private toastService: MessageService,
    private spinnerService: LoadingSpinnerService
  ) {
    console.log("stateee",this.router?.getCurrentNavigation()?.extras.state)
    this.feedbackDetails = this.router?.getCurrentNavigation()?.extras.state
  }

  ngOnInit() {
    console.log(this.route)
    this.feedbackType = this.route.snapshot.url[1].path
    // this.route.paramMap.subscribe((e: any) => {
    //   console.log(e)
    // })
    this.state$ = this.route.paramMap
      .pipe(map(() => window.history.state))
  
      
  }

  onBack(){
    window.history.back();
  }

}
