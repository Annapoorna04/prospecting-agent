import { Component } from '@angular/core';
import { LoadingSpinnerService } from 'src/app/shared/services/loading-spinner.service';


@Component({
  selector: 'hb-spinner',
  templateUrl: './spinner.component.html',
  styleUrls: ['./spinner.component.scss']
})
export class SpinnerComponent {
  loading: boolean = false;

  constructor(private loadingService: LoadingSpinnerService) {
    this.loadingService.loading$.subscribe((value) => {
      this.loading = value;
    });
    
  }
}
