import { Component, OnDestroy, ChangeDetectorRef } from '@angular/core';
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

  constructor(
    private loadingService: LoadingSpinnerService,
    private cdr: ChangeDetectorRef
  ) {
    this.subscription = this.loadingService.loading$.subscribe((value: boolean) => {
      setTimeout(() => {
        this.loading = value;
        this.cdr.markForCheck();
      }, 0);
    });
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }
}
