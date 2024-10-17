import { Component, OnDestroy } from '@angular/core';
import { LoadingSpinnerService } from '../../../services/loading-spinner.service';
import { Subscription } from 'rxjs';

@Component({
  selector: 'hb-spinner',
  templateUrl: './spinner.component.html',
  styleUrls: ['./spinner.component.scss']
})
export class SpinnerComponent implements OnDestroy {
  loading: boolean = false;
  private subscription: Subscription;

  constructor(private loadingService: LoadingSpinnerService) {
    this.subscription = this.loadingService.loading$.subscribe((value: boolean) => {
      this.loading = value;
    });
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}
