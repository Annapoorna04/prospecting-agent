import { Component } from '@angular/core';
import { CompanyService } from '../../services/company.service';
import { UserService } from '../../../../shared/services/user.service';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';
import { LoadingSpinnerService } from '../../../../shared/services/loading-spinner.service';

@Component({
  selector: 'hb-coupon-page',
  templateUrl: './coupon-page.component.html',
  styleUrl: './coupon-page.component.scss'
})
export class CouponPageComponent {

  couponCode: string = ''
  loginData: any
  currentPlan: any;

  constructor(
    private companyService: CompanyService,
    private userService: UserService,
    private router: Router,
    private route: ActivatedRoute,
    private toastService: MessageService,
    private loadingService: LoadingSpinnerService
  ) {
    this.loginData = this.userService.getLoginData();
    console.log(this.loginData);
  }

  ngOnInit(){
    this.currentPlan = this.route.snapshot?.queryParams?.['plan'];
  }

  redeemCoupon() {
    this.loadingService.showLoading();
    const body = {
      couponCode: this.couponCode,
      emailID: this.loginData.email,
      companyID: this.loginData.companyID
    }

    this.companyService.redeemCoupon(body).subscribe((data: any) => {
      console.log(data);
      if (data.success) {
        let userDetailObject = { ...this.loginData, walletPoints: 10 }
        localStorage.setItem('loginData', JSON.stringify(userDetailObject))
        this.loadingService.hideLoading();
        this.router.navigate(["/company/dashboard"], { queryParams: { plan: this.currentPlan } });
        setTimeout(() => {
          this.toastService.add({
            summary: 'Coupon Redeem',
            severity: 'success',
            detail: 'Coupon redeemed successfully.',
          });
        })
      } else {
        this.loadingService.hideLoading();
        setTimeout(() => {
          this.toastService.add({
            summary: 'Coupon Redeem',
            severity: 'error',
            detail: 'Coupon failed to redeemed.',
          });
        })
      }
    }, error => {
      this.loadingService.hideLoading();
      let err: any = sessionStorage.getItem('errorMassage') ? sessionStorage.getItem('errorMassage') : ''
      console.log(err);
      this.toastService.add({
        severity: 'error',
        summary: 'Cupon Reedemed',
        detail: err,
        life: 3000,
      });
    })
  }

}
