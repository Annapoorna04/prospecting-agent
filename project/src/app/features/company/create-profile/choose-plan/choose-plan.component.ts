import { Component, ElementRef, EventEmitter, OnInit, Output, Renderer2, ViewChild } from '@angular/core';
import { Router } from '@angular/router';
import { environment } from '../../../../../environments/environment';
import { SubscriptionPlanConstants, SubscriptionPlanDetailsConstants } from '../../../../shared/constants/shared.constants';
@Component({
  selector: 'hb-choose-plan',
  templateUrl: './choose-plan.component.html',
  styleUrls: ['./choose-plan.component.scss']
})
export class ChoosePlanComponent implements OnInit {

  @ViewChild('freePackage', { static: true, read: ElementRef }) freePackageRef!: ElementRef;
  @ViewChild('basicPackage', { static: true, read: ElementRef }) basicPackageRef!: ElementRef;
  @ViewChild('premiumPackage', { static: true, read: ElementRef }) premiumPackageRef!: ElementRef;
  @ViewChild('platinumPackage', { static: true, read: ElementRef }) platinumPackageRef!: ElementRef;
  @ViewChild('enterprisePackage', { static: true, read: ElementRef }) enterprisePackageRef!: ElementRef;


  @Output() onStepSelection: EventEmitter<number> = new EventEmitter<number>();

  constructor(private router: Router, private renderer: Renderer2) { }
  ngOnInit(): void {

  }

  onBackClick() {
    console.log('number emited')
    this.onStepSelection.emit(1);
  }

  SubscriptionPlanConstants = SubscriptionPlanConstants
  SubscriptionPlanDetailsConstants: any = SubscriptionPlanDetailsConstants
  selectedTab = this.SubscriptionPlanConstants.premium
  selectedSubscriptionType = 'monthly'

  onSave() {
    this.router.navigate(['/company/payment-checkout'], {
      queryParams: {
        plan_type: this.selectedTab,
        amount: this.selectedSubscriptionType == 'monthly' ? this.SubscriptionPlanDetailsConstants[`${this.selectedTab.toLowerCase()}`].monthly_price : this.SubscriptionPlanDetailsConstants[`${this.selectedTab.toLowerCase()}`].yearly_price,
        subscription_type: this.selectedSubscriptionType,
        total_creds: this.SubscriptionPlanDetailsConstants[`${this.selectedTab.toLowerCase()}`].total_creds,
        total_free_creds: this.SubscriptionPlanDetailsConstants[`${this.selectedTab.toLowerCase()}`].free_creds,
      },
    })
  }
  images = {
    credit: `${environment.imageSrc}/credit.png`,
    chat: `${environment.imageSrc}/chat.png`,
    bi: `${environment.imageSrc}/bi.png`,
    oi: `${environment.imageSrc}/oi.png`,
    oi2: `${environment.imageSrc}/oi-2.png`,
    pi: `${environment.imageSrc}/pi.png`,
    pi2: `${environment.imageSrc}/pi-2.png`,
  }

  selectDiv(val: string) {


    let prevSelectedTab = JSON.parse(JSON.stringify(this.selectedTab))
    this.selectedTab = val
    let curentTab: any = this.getSelectedDiv(val)

    const newDiv = this.renderer.createElement('div');
    this.renderer.addClass(newDiv, 'active-grid');
    const svgMarkup = `
       <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
         <path d="M20 6L9 17L4 12" stroke="black" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
       </svg>
     `;
    newDiv.innerHTML = svgMarkup;
    this.renderer.appendChild(curentTab.nativeElement, newDiv);
    this.removeActiveGrid(prevSelectedTab)
  }

  removeActiveGrid(val: any) {
    let curentTab: any = this.getSelectedDiv(val)
    const activeGrid = curentTab.nativeElement.querySelector('.active-grid');
    this.renderer.removeChild(curentTab.nativeElement, activeGrid);

  }

  getSelectedDiv(val: string) {

    let activeDiv: ElementRef | undefined

    switch (val) {
      case SubscriptionPlanConstants.free:
        activeDiv = this.freePackageRef;
        break;

      case SubscriptionPlanConstants.basic:
        activeDiv = this.basicPackageRef;
        break;

      case SubscriptionPlanConstants.premium:
        activeDiv = this.premiumPackageRef;
        break;

      case SubscriptionPlanConstants.platinum:
        activeDiv = this.platinumPackageRef;
        break;

      default:
        break;
    }
    return activeDiv

  }
}
