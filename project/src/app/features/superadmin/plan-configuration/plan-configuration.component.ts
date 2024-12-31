import { Component } from '@angular/core';
import { FormGroup } from '@angular/forms';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ActivatedRoute, Router } from '@angular/router';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'hb-plan-configuration',
  templateUrl: './plan-configuration.component.html',
  styleUrl: './plan-configuration.component.scss'
})
export class PlanConfigurationComponent {
  searchForm! : FormGroup;
  block:any;
  config =  [
    {
      planName: 'Pay as you go',
      description: 'Lorem ipsum dolor sit tempor ......',
      interviewServices: 'Ebot Interview',
      planStartDate: '6-20-2024',
      discount: 12,
      planEndDate: '6-20-2024',
      status: 'Active'
    },
    {
      planName: 'Pay as you go',
      description: 'Lorem ipsum dolor ascv por ......',
      interviewServices: 'Ebot Interview',
      planStartDate: '6-25-2024',
      discount: 13,
      planEndDate: '6-25-2024',
      status: 'Inactive'
    },
    {
      planName: 'Pay as you go',
      description: 'Lorem ipsum dolor ascv por ......',
      interviewServices: 'Ebot Interview',
      planStartDate: '6-25-2024',
      discount: 13,
      planEndDate: '6-25-2024',
      status: 'Active'
    },
    {
      planName: 'Pay as you go',
      description: 'Lorem ipsum dolor ascv por ......',
      interviewServices: 'Ebot Interview',
      planStartDate: '6-25-2024',
      discount: 13,
      planEndDate: '6-25-2024',
      status: 'Inactive'
    },
    {
      planName: 'Pay as you go',
      description: 'Lorem ipsum dolor ascv por ......',
      interviewServices: 'Ebot Interview',
      planStartDate: '6-25-2024',
      discount: 13,
      planEndDate: '6-25-2024',
      status: 'Inactive'
    },
    {
      planName: 'Pay as you go',
      description: 'Lorem ipsum dolor ascv por ......',
      interviewServices: 'Ebot Interview',
      planStartDate: '6-25-2024',
      discount: 13,
      planEndDate: '6-25-2024',
      status: 'Inactive'
    },
    {
      planName: 'Pay as you go',
      description: 'Lorem ipsum dolor ascv por ......',
      interviewServices: 'Ebot Interview',
      planStartDate: '6-25-2024',
      discount: 13,
      planEndDate: '6-25-2024',
      status: 'Inactive'
    },
    {
      planName: 'Pay as you go',
      description: 'Lorem ipsum dolor ascv por ......',
      interviewServices: 'Ebot Interview',
      planStartDate: '6-25-2024',
      discount: 13,
      planEndDate: '6-25-2024',
      status: 'Inactive'
    },
    {
      planName: 'Pay as you go',
      description: 'Lorem ipsum dolor ascv por ......',
      interviewServices: 'Ebot Interview',
      planStartDate: '6-25-2024',
      discount: 13,
      planEndDate: '6-25-2024',
      status: 'Inactive'
    },
    {
      planName: 'Pay as you go',
      description: 'Lorem ipsum dolor ascv por ......',
      interviewServices: 'Ebot Interview',
      planStartDate: '6-25-2024',
      discount: 13,
      planEndDate: '6-25-2024',
      status: 'Inactive'
    },
    {
      planName: 'Pay as you go',
      description: 'Lorem ipsum dolor ascv por ......',
      interviewServices: 'Ebot Interview',
      planStartDate: '6-25-2024',
      discount: 13,
      planEndDate: '6-25-2024',
      status: 'Inactive'
    },
    {
      planName: 'Pay as you go',
      description: 'Lorem ipsum dolor ascv por ......',
      interviewServices: 'Ebot Interview',
      planStartDate: '6-25-2024',
      discount: 13,
      planEndDate: '6-25-2024',
      status: 'Inactive'
    },
    {
      planName: 'Pay as you go',
      description: 'Lorem ipsum dolor ascv por ......',
      interviewServices: 'Ebot Interview',
      planStartDate: '6-25-2024',
      discount: 13,
      planEndDate: '6-25-2024',
      status: 'Inactive'
    },
    {
      planName: 'Pay as you go',
      description: 'Lorem ipsum dolor ascv por ......',
      interviewServices: 'Ebot Interview',
      planStartDate: '6-25-2024',
      discount: 13,
      planEndDate: '6-25-2024',
      status: 'Inactive'
    },
    {
      planName: 'Pay as you go',
      description: 'Lorem ipsum dolor ascv por ......',
      interviewServices: 'Ebot Interview',
      planStartDate: '6-25-2024',
      discount: 13,
      planEndDate: '6-25-2024',
      status: 'Inactive'
    },

    
  ];
  items =[
    {
      label: 'De-activate',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" width="25" height="26" viewBox="0 0 25 26" fill="none">
          <g clip-path="url(#clip0_14329_39439)">
          <path d="M5.83341 4.66666C6.27544 4.66666 6.69937 4.84225 7.01193 5.15481C7.32449 5.46737 7.50008 5.8913 7.50008 6.33332C7.50008 6.77535 7.32449 7.19927 7.01193 7.51183C6.69937 7.82439 6.27544 7.99999 5.83341 7.99999C5.39139 7.99999 4.96746 7.82439 4.6549 7.51183C4.34234 7.19927 4.16675 6.77535 4.16675 6.33332C4.16675 5.8913 4.34234 5.46737 4.6549 5.15481C4.96746 4.84225 5.39139 4.66666 5.83341 4.66666Z" stroke="#1BA80F" stroke-width="1.66667"/>
          <path d="M19.1666 1.33334H5.83325C4.50717 1.33334 3.2354 1.86013 2.29772 2.79781C1.36004 3.73549 0.833252 5.00726 0.833252 6.33334C0.833252 7.65943 1.36004 8.9312 2.29772 9.86888C3.2354 10.8066 4.50717 11.3333 5.83325 11.3333H19.1666C19.8232 11.3333 20.4734 11.204 21.08 10.9527C21.6866 10.7015 22.2378 10.3332 22.7021 9.86888C23.1664 9.40458 23.5347 8.85339 23.786 8.24676C24.0373 7.64013 24.1666 6.98995 24.1666 6.33334C24.1666 5.67673 24.0373 5.02655 23.786 4.41993C23.5347 3.8133 23.1664 3.2621 22.7021 2.79781C22.2378 2.33352 21.6866 1.96522 21.08 1.71395C20.4734 1.46267 19.8232 1.33334 19.1666 1.33334ZM19.1666 21.3333C18.7246 21.3333 18.3006 21.1577 17.9881 20.8452C17.6755 20.5326 17.4999 20.1087 17.4999 19.6667C17.4999 19.2246 17.6755 18.8007 17.9881 18.4882C18.3006 18.1756 18.7246 18 19.1666 18C19.6086 18 20.0325 18.1756 20.3451 18.4882C20.6577 18.8007 20.8333 19.2246 20.8333 19.6667C20.8333 20.1087 20.6577 20.5326 20.3451 20.8452C20.0325 21.1577 19.6086 21.3333 19.1666 21.3333Z" stroke="#1BA80F" stroke-width="1.66667"/>
          <path d="M5.83325 24.6667H19.1666C20.4927 24.6667 21.7644 24.1399 22.7021 23.2022C23.6398 22.2645 24.1666 20.9927 24.1666 19.6667C24.1666 18.3406 23.6398 17.0688 22.7021 16.1311C21.7644 15.1934 20.4927 14.6667 19.1666 14.6667H5.83325C4.50717 14.6667 3.2354 15.1934 2.29772 16.1311C1.36004 17.0688 0.833252 18.3406 0.833252 19.6667C0.833252 20.9927 1.36004 22.2645 2.29772 23.2022C3.2354 24.1399 4.50717 24.6667 5.83325 24.6667Z" stroke="#1BA80F" stroke-width="1.66667"/>
          </g>
          <defs>
          <clipPath id="clip0_14329_39439">
          <rect width="25" height="25" fill="white" transform="translate(0 0.5)"/>
          </clipPath>
          </defs>
          </svg>`,
      command: (event: any) => {
        this.dialogVisible = true;
      }

    },
    {
      label: 'Payment History',
       svg:`<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M14.5491 12C14.5491 12.663 14.2857 13.2989 13.8168 13.7678C13.348 14.2366 12.7121 14.5 12.0491 14.5C11.386 14.5 10.7501 14.2366 10.2813 13.7678C9.81246 13.2989 9.54907 12.663 9.54907 12C9.54907 11.337 9.81246 10.7011 10.2813 10.2322C10.7501 9.76339 11.386 9.5 12.0491 9.5C12.7121 9.5 13.348 9.76339 13.8168 10.2322C14.2857 10.7011 14.5491 11.337 14.5491 12Z" stroke="#5856D6" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        <path d="M18.51 12H18.5M5.5 12H5.491M2 12C2 8.463 2 6.694 3.053 5.513C3.22167 5.32367 3.40633 5.14967 3.607 4.991C4.862 4 6.741 4 10.5 4H13.5C17.259 4 19.138 4 20.392 4.99C20.5933 5.15 20.7783 5.32433 20.947 5.513C22 6.693 22 8.463 22 12C22 15.537 22 17.306 20.947 18.487C20.7774 18.6767 20.5917 18.8514 20.392 19.009C19.138 20 17.26 20 13.5 20H10.5C6.741 20 4.862 20 3.607 19.01C3.40756 18.852 3.2222 18.677 3.053 18.487C2 17.307 2 15.537 2 12Z" stroke="#5856D6" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`,
      command: (event: any) => {
        this.router.navigate(['/superAdmin/plan-configuration/add-plan-configuration']);
      }
    },
  ]
  dialogVisible : boolean = false;
  constructor(
    private toastService: MessageService,
    private router: Router,
    private sanitizer: DomSanitizer
 )
  {
   
  }
  onCancel(){
    this.dialogVisible = false;

  }
  onConfirm(){
    this.dialogVisible = false;

  }
   getSvg(svgContent: string): SafeHtml {
      return this.sanitizer.bypassSecurityTrustHtml(svgContent);
    }
    openMenu(menu: any, event: MouseEvent, rowIndex: number): void {
      console.log('Menu opened for row:', rowIndex);
      menu.toggle(event);
  }
  getMenuItems(transaction: any) {
    return this.items.map((item) => ({
      ...item,
      // command: () => item.command(transaction),
    }));
  }
  

}
