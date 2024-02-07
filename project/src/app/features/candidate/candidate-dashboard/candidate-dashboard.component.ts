import { Component, OnInit, ViewChild } from '@angular/core';
import { IMasterDataState, getDefaultMasterData } from '../../../core/store/master-data/master-data.state';
import { ICity, IMasterData, IState } from '../../../shared/models/master-data.model';
import { IAppState } from '../../../core/store/core.state';
import { Store } from '@ngrx/store';
import { selectMasterData } from '../../../core/store/master-data/master-data.selectors';
import { ICompany, getDefaultCompany } from '../../../core/interfaces/company';
import { FormControl, FormGroup } from '@angular/forms';
import { UserService } from '../../../shared/services/user.service';
import { Panel } from 'primeng/panel';

@Component({
  selector: 'hb-candidate-dashboard',
  templateUrl: './candidate-dashboard.component.html',
  styleUrl: './candidate-dashboard.component.scss'
})
export class CandidateDashboardComponent implements OnInit {
  selectedStatus: any;
  salaryRange: [number, number] = [30, 70];
  selectedCity: any;


  //utkrista code starts


  @ViewChild('toggleablePanel') toggleablePanel: Panel | any;
  @ViewChild('toggleablePanel1') toggleablePanel1: Panel | any;
  @ViewChild('toggleablePanel2') toggleablePanel2: Panel | any;
  @ViewChild('toggleablePanel3') toggleablePanel3: Panel | any;


  pageSizeOption: any[] = [
    { name: 20, value: 20 },
    { name: 30, value: 30 },
    { name: 40, value: 40 },
  ]


  sortByOption: any[] = [
    { name: 'Posted Date', value: 'posted_date' },
    { name: 'Active', value: 'active' },
    { name: 'Inactive', value: 'inactive' },
  ]

  filterFormGroup: any



  jobStatus: any[] = [{
    title: 'Draft',
    value: 30
  }, {
    title: 'Open',
    value: 30
  }, {
    title: 'Onhold',
    value: 30
  }, {
    title: 'Closed',
    value: 30
  }, {
    title: 'Cancelled',
    value: 30
  }]

  jobType: any[] = [{
    title: 'Full Time',
    value: 30
  }, {
    title: 'Part Time',
    value: 30
  }]

  jobPostedBy: any[] = [{
    title: 'Me',
    value: 30
  },
  {
    title: 'rathiba@scadea.com',
    value: 30
  }, {
    title: 'narendra@scadea.com',
    value: 30
  }, {
    title: 'ashish@scadea.com',
    value: 30
  }, {
    title: 'suresh@scadea.com',
    value: 30
  }]

  sampleJd = {
    "name": "Web Developer",
    "job_code": "HBJ001",
    "candidates_Applied": 200,
    "open_position": 3,
    "status": "open",
    "location": "Hyderabad, India",
    "posted_by": "Rathibha",
    "postedOn": "19-01-2024",
    "jobStatus": "Reopen"
  }

  jobDescription = [
    {
      "name": "Web Developer",
      "job_code": "HBJ001",
      "candidates_Applied": 200,
      "open_position": 3,
      "status": "open",
      "location": "Hyderabad, India",
      "posted_by": "Rathibha",
      "postedOn": "19-01-2024",
      "jobStatus": "Reopen"
    },
    {
      "name": "Software Engineer",
      "job_code": "SE002",
      "candidates_Applied": 150,
      "open_position": 2,
      "status": "closed",
      "location": "Bangalore, India",
      "posted_by": "Karthik",
      "postedOn": "21-01-2024",
      "jobStatus": "Repost"
    },
    {
      "name": "Data Analyst",
      "job_code": "DA003",
      "candidates_Applied": 180,
      "open_position": 5,
      "status": "cancelled",
      "location": "Mumbai, India",
      "posted_by": "Shreya",
      "postedOn": "22-01-2024",
      "jobStatus": "New"
    },
    {
      "name": "UI/UX Designer",
      "job_code": "UXD004",
      "candidates_Applied": 120,
      "open_position": 4,
      "status": "onhold",
      "location": "Chennai, India",
      "posted_by": "Nandini",
      "postedOn": "23-01-2024",
      "jobStatus": "Reopen"
    },
    {
      "name": "Network Administrator",
      "job_code": "NA005",
      "candidates_Applied": 220,
      "open_position": 1,
      "status": "open",
      "location": "Delhi, India",
      "posted_by": "Vikram",
      "postedOn": "24-01-2024",
      "jobStatus": "Repost"
    },
    {
      "name": "Java Developer",
      "job_code": "JD006",
      "candidates_Applied": 170,
      "open_position": 2,
      "status": "closed",
      "location": "Pune, India",
      "posted_by": "Arun",
      "postedOn": "25-01-2024",
      "jobStatus": "New"
    },
    {
      "name": "Mobile App Developer",
      "job_code": "MAD007",
      "candidates_Applied": 130,
      "open_position": 3,
      "status": "open",
      "location": "Jaipur, India",
      "posted_by": "Meera",
      "postedOn": "26-01-2024",
      "jobStatus": "Reopen"
    },
    {
      "name": "Database Administrator",
      "job_code": "DBA008",
      "candidates_Applied": 190,
      "open_position": 1,
      "status": "cancelled",
      "location": "Kolkata, India",
      "posted_by": "Sujit",
      "postedOn": "27-01-2024",
      "jobStatus": "Repost"
    },
    {
      "name": "Frontend Developer",
      "job_code": "FED009",
      "candidates_Applied": 110,
      "open_position": 4,
      "status": "onhold",
      "location": "Ahmedabad, India",
      "posted_by": "Preeti",
      "postedOn": "28-01-2024",
      "jobStatus": "New"
    },
    {
      "name": "System Analyst",
      "job_code": "SA010",
      "candidates_Applied": 250,
      "open_position": 2,
      "status": "open",
      "location": "Lucknow, India",
      "posted_by": "Rajat",
      "postedOn": "29-01-2024",
      "jobStatus": "Reopen"
    }
  ]

  items = [{
    label: 'Edit',
    command: () => {
    }
  },
  {
    label: 'On Hold',
    command: () => {
    },
  },
  {
    label: 'Close',
    command: () => {
    },
  },
  {
    label: 'Cancel',
    command: () => {
    }
  }
  ]

  ngAfterViewInit(): void {
    this.toggleablePanel.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel1.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel1.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel2.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel2.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel3.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel3.expandIcon = 'pi pi-chevron-up';
  }

  getColorBasedOnStatus(value: any): string {
    switch (value) {
      case 'open':
        return 'green';
      case 'closed':
        return 'red';
      case 'cancelled':
        return 'orange';
      case 'onhold':
        return 'blue';
      default:
        return 'black'; // Default color if status doesn't match any condition
    }
  }

  getColorBasedOnJobStatus(value: any): string {
    switch (value) {
      case 'Reopen':
        return '#1BA80F';
      case 'New':
        return '';
      case 'Repost':
        return '#17A1FA';
      default:
        return ''; // Default color if status doesn't match any condition
    }
  }

  /// utkrista code ends



  masterData: IMasterData | IMasterDataState | null = getDefaultMasterData();
  currentCompany: ICompany | null = getDefaultCompany();

  states?: IState[] = [];
  cities?: ICity[] = [];
  filter = true
  candidateFormGroup: any

  jobs = [
    { name: 'Angular Developer', value: 'Angular Developer' },
    { name: 'Dotnet Developer', value: 'Dotnet Developer' },
    { name: 'Java Developer', value: 'Java Developer' },
    { name: 'PHP Developer', value: 'PHP Developer' }
  ]

  loginData: any
  constructor(
    private store: Store<IAppState>,
    private userService: UserService
  ) {

  }

  ngOnInit(): void {


    // from utkrista
    this.filterFormGroup = new FormGroup({
      pageSize: new FormControl(20),
      sortBy: new FormControl('posted_date')
    })

    // utkrista code ends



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
