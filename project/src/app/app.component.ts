import { Component, OnInit } from '@angular/core';
import { NavigationEnd, NavigationError, NavigationStart, Router, RouterOutlet } from '@angular/router';
import { CoreModule } from './core/core.module';
import { CommonService } from './shared/services/common.service';
// import { UserService } from './shared/services/user.service';
import { CompanyService } from './features/company/services/company.service';
import { CandidateSharedService } from './shared/services/candidate.service';
import { AuthGuard } from './core/guards/auth.guard';
import { PaymentService } from './features/company/services/payment.service';
import { MessageService } from 'primeng/api';
// import { BrowserModule } from '@angular/platform-browser';
// import { BrowserAnimationsModule } from '@angular/platform-browser/animations';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, CoreModule],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss',
  providers: [CommonService, CompanyService, CandidateSharedService],
  host: { ngSkipHydration: 'true' }
})
export class AppComponent implements OnInit {
  title = 'hiperbrains-ui';

  constructor(private router: Router,
    private toastService: MessageService,
    private paymentService: PaymentService) {

  }
  ngOnInit(): void {
    // this.router.events.subscribe(event => {
    //   if (sessionStorage.getItem('errorPaymentApi') == 'true') {
    //     if (event instanceof NavigationStart) {
    //       this.paymentService.retryPaymentIntent().subscribe((data: any) => {
    //         sessionStorage.setItem('errorPaymentApi','false')
    //         this.toastService.add({
    //           summary: 'Subscription',
    //           severity: '',
    //           detail: 'Error fetching subscription',
    //         });
    //       })
    //     }
    //   }
    // });

  }


}
