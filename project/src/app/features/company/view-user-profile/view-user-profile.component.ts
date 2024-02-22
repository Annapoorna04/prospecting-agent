import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { environment } from '../../../../environments/environment';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { IAppState } from '../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { CompanyService } from '../services/company.service';
import { UserService } from '../../../shared/services/user.service';
import { LoadingSpinnerService } from '../../../shared/services/loading-spinner.service';

@Component({
  selector: 'hb-view-user-profile',
  templateUrl: './view-user-profile.component.html',
  styleUrl: './view-user-profile.component.scss',
})
export class ViewUserProfileComponent {
  masterData: any;
  visible!: boolean;
  gender = [
    {
      genderName: 'Male',
    },
    {
      genderName: 'Female',
    },
  ];
  maxDate: Date = new Date();
  basicDetailsFormGroup = new FormGroup({
    role: new FormControl(null, [Validators.required]),
    department: new FormControl(null, [Validators.required]),
    gender: new FormControl(null, [Validators.required]),
    dob: new FormControl('', [Validators.required]),
  })
  loginData: any

  images = {
    user: `${environment.imageSrc}/userimage-new.png`,
  };

  fetchedData:any

  constructor(private store: Store<IAppState>,
    private service: CompanyService,
    private userService: UserService,
    private loadingService: LoadingSpinnerService,
  ) { }

  ngOnInit() {


    this.loginData = this.userService.getLoginData()
    this.store.select(selectMasterData).subscribe((masterData) => {
      this.masterData = masterData;
    });

    this.fetchUserData()

  }

  validImage = false

  fetchUserData() {
    this.loadingService.showLoading()
    this.service.getCompanyUser(this.loginData.userID).subscribe({
      next: (data: any) => {
        console.log(data)
        this.loadingService.hideLoading()
        this.fetchedData = data.data
        this.isImageValid(`${this.fetchedData.profilePhoto}`).then((e:any)=>{
          this.validImage = e
        })
      }, 
      error: (err: any) => {
        this.loadingService.hideLoading()
      }
    })
  }

 

  showDialog() {
    this.visible = true;
  }
  closeModal() {
    this.visible = false;
  }

  getSkills(data:any){;
    let temp:any = []
      if(data?.length >= 1){
        data.forEach((dat:any)=>{
          let transformedValue = this.masterData?.skills?.find((c:any) => c.skillID === dat.skillID)?.skillName ?? '';
          temp.push(` ${transformedValue} [${dat.yearsOfExperience} Yrs]`)
        })
      }
      return temp.toString()
  } 

  isImageValid(imageUrl: string): Promise<boolean> {
    return new Promise<boolean>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        resolve(true);
      };
      img.onerror = () => {
        resolve(false);
      };
      img.src = imageUrl;
    });
  }

}
