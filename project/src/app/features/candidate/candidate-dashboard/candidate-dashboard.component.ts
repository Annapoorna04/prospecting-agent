import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IMasterDataState, getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { ICity, IMasterData, IState } from '../../../shared/models/master-data.model';
import { IAppState } from '../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { ICompany, getDefaultCompany } from '../../../core/interfaces/company';
import { FormControl, FormGroup } from '@angular/forms';
import { UserService } from '../../../shared/services/user.service';

@Component({
  selector: 'hb-candidate-dashboard',
  templateUrl: './candidate-dashboard.component.html',
  styleUrl: './candidate-dashboard.component.scss'
})
export class CandidateDashboardComponent implements OnInit {
  masterData: IMasterData | IMasterDataState | null = getDefaultMasterData();
  currentCompany: ICompany | null = getDefaultCompany();

  states?: IState[] = [];
  cities?: ICity[] = [];
  filter = true
  candidateFormGroup: any

  jobs = [
    {name:'Angular Developer',value:'Angular Developer'},
    {name:'Dotnet Developer',value:'Dotnet Developer'},
    {name:'Java Developer',value:'Java Developer'},
    {name:'PHP Developer',value:'PHP Developer'}
  ]

  loginData:any
  constructor(
     private store: Store<IAppState>,
     private userService:UserService
    ){

  }

  ngOnInit(): void {
    this.loginData = this.userService.getLoginData()

    this.store.select(selectMasterData).subscribe(masterData => {
      this.masterData = masterData
    });

    this.candidateFormGroup = new FormGroup({
      countryID: new FormControl(this.loginData?.user.countryID),
      stateID: new FormControl(),
      jobId: new FormControl(),
    })
    this.setStates(this.candidateFormGroup.value.countryID)
  }

  setStates(countryId: number): void {
    this.states = this.masterData?.states
      ?.filter(s => s.countryID === countryId)
      .sort((a, b) => a.stateName.localeCompare(b.stateName));
    if (this.states?.length) this.setCities(this.currentCompany?.stateID ?? this.states?.[0]?.stateID);
  }

  setCities(stateId: number | null): void {
    this.cities = this.masterData?.cities
      ?.filter(s => s.stateID === stateId)
      ?.sort((a, b) => a.cityName.localeCompare(b.cityName));
  }

}
