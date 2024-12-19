import { Component, ViewChild } from '@angular/core';
import { CoreModule } from "../../../core/core.module";
import { SharedModule } from "../../../shared/shared.module";
import { FormBuilder, FormGroup } from '@angular/forms';
import { Panel } from 'primeng/panel';

@Component({
  selector: 'hb-super-admin-jobseekers',
  templateUrl: './super-admin-jobseekers.component.html',
  styleUrl: './super-admin-jobseekers.component.scss'
})
export class SuperAdminJobseekersComponent {
  @ViewChild('toggleablePanel') toggleablePanel: Panel | any;
  @ViewChild('toggleablePanel1') toggleablePanel1: Panel | any;
  @ViewChild('toggleablePane2') toggleablePane2: Panel | any;
  @ViewChild('toggleablePanel3') toggleablePanel3: Panel | any;
  @ViewChild('toggleablePanel4') toggleablePanel4: Panel | any;
  @ViewChild('toggleablePanel5') toggleablePanel5: Panel | any;
  @ViewChild('toggleablePanel6') toggleablePanel6: Panel | any;
  @ViewChild('toggleablePanel7') toggleablePanel7: Panel | any;
  filterForm: FormGroup = new FormGroup({})// For search input
  // isScreenSizeGreaterThan500: boolean = window.innerWidth > 500;
  candidateList: any[] = [
    {
      name: 'John Doe',
      experience: 5,
      expectedSalary: 120000,
      currentLocationCityID: 101,
      profilePhoto: 'https://via.placeholder.com/80',
      employments: [
        { companyName: 'Tech Solutions Ltd.', jobTitle: 'Senior Developer' }
      ],
      preferedLocationCityID: [102, 105],
      skills: [{ skillName: 'Angular' }, { skillName: 'TypeScript' }, { skillName: 'Node.js' }],
      number: '+1-123-456-7890',
      email: 'john.doe@example.com',
      checked: false,
      educations: [
        { degreeID: 1, school: 'University of Technology' }
      ]
    },
    {
      name: 'Jane Smith',
      experience: 3,
      expectedSalary: 90000,
      currentLocationCityID: 102,
      profilePhoto: 'https://via.placeholder.com/80',
      employments: [
        { companyName: 'InnovateX Inc.', jobTitle: 'Frontend Developer' }
      ],
      preferedLocationCityID: [101],
      skills: [{ skillName: 'React' }, { skillName: 'Redux' }, { skillName: 'CSS' }],
      number: '+1-987-654-3210',
      email: 'jane.smith@example.com',
      checked: false,
      educations: [
        { degreeID: 2, school: 'Creative Design Academy' }
      ]
  
    },
    {
      name: 'Michael Johnson',
      experience: 7,
      expectedSalary: 150000,
      currentLocationCityID: 103,
      profilePhoto: 'https://via.placeholder.com/80',
      employments: [
        { companyName: 'CloudSoft Corp.', jobTitle: 'Tech Lead' }
      ],
      preferedLocationCityID: [104, 105],
      skills: [{ skillName: 'AWS' }, { skillName: 'DevOps' }, { skillName: 'Python' }],
      number: '+1-555-666-7777',
      email: 'michael.johnson@example.com',
      checked: false,
      educations: [
        { degreeID: 3, school: 'Global IT University' }
      ]
    },
    {
      name: 'Emily Davis',
      experience: 2,
      expectedSalary: 70000,
      currentLocationCityID: 104,
      profilePhoto: 'https://via.placeholder.com/80',
      employments: [
        { companyName: 'NextGen Systems', jobTitle: 'Junior Developer' }
      ],
      preferedLocationCityID: [101, 103],
      skills: [{ skillName: 'HTML' }, { skillName: 'CSS' }, { skillName: 'JavaScript' }],
      number: '+1-222-333-4444',
      email: 'emily.davis@example.com',
      checked: false,
      educations: []
    },
    {
      name: 'Emily Davis',
      experience: 2,
      expectedSalary: 70000,
      currentLocationCityID: 104,
      profilePhoto: 'https://via.placeholder.com/80',
      employments: [
        { companyName: 'NextGen Systems', jobTitle: 'Junior Developer' }
      ],
      preferedLocationCityID: [101, 103],
      skills: [{ skillName: 'HTML' }, { skillName: 'CSS' }, { skillName: 'JavaScript' }],
      number: '+1-222-333-4444',
      email: 'emily.davis@example.com',
      checked: false,
      educations: []
    },
    
  ];
  pageSizeList = [{ value: 10 }, { value: 20 }, { value: 50 }];
  sortByList = [{ name: 'Name', value: 'name' }, { name: 'Experience', value: 'experience' }];
  selectAllChecked = false;
  numberModal = false
  showExtraLocation: boolean = false;
  locationTemp: any
  totalRecords: number = 0;
  seletedNumber: any
  isBlocked: boolean = false;
  paginationArray: any[] = []
  departmentTemp: string = ''; // Search term for filtering departments
  showExtraDepartment: boolean = false;
  industryTemp: string = ''; // Search term for filtering industries
  showExtraInductry: boolean = false;
  selectAllState: boolean = false;
  first: number = 1;
  rows: number = 10;
  locationFilterList = [
    { cityID: 1, cityName: 'New York', count: 150, display: true },
    { cityID: 2, cityName: 'Los Angeles', count: 120, display: true },
    { cityID: 3, cityName: 'Chicago', count: 90, display: true },
    { cityID: 4, cityName: 'Houston', count: 80, display: true },
    { cityID: 5, cityName: 'San Francisco', count: 60, display: true },
    { cityID: 6, cityName: 'Miami', count: 45, display: true },
    { cityID: 7, cityName: 'Boston', count: 40, display: true },
    { cityID: 8, cityName: 'Seattle', count: 35, display: true },
    { cityID: 9, cityName: 'Denver', count: 30, display: true },
    { cityID: 10, cityName: 'San Diego', count: 25, display: true }
  ]
  departmentFilterList = [
    { departmentID: 1, departmentName: 'Engineering', count: 120, display: true, checked: false },
    { departmentID: 2, departmentName: 'Human Resources', count: 45, display: true, checked: false },
    { departmentID: 3, departmentName: 'Marketing', count: 78, display: true, checked: false },
    { departmentID: 4, departmentName: 'Finance', count: 56, display: true, checked: false },
    { departmentID: 5, departmentName: 'Sales', count: 89, display: true, checked: false },
    { departmentID: 6, departmentName: 'Product Management', count: 34, display: true, checked: false },
    { departmentID: 7, departmentName: 'Customer Support', count: 67, display: true, checked: false }
  ];
  IndustryFilterList = [
    { industryID: 1, industryName: 'Information Technology', count: 200, display: true, checked: false },
    { industryID: 2, industryName: 'Healthcare', count: 150, display: true, checked: false },
    { industryID: 3, industryName: 'Finance', count: 130, display: true, checked: false },
    { industryID: 4, industryName: 'Education', count: 100, display: true, checked: false },
    { industryID: 5, industryName: 'Manufacturing', count: 90, display: true, checked: false },
    { industryID: 6, industryName: 'Retail', count: 85, display: true, checked: false },
    { industryID: 7, industryName: 'Transportation', count: 70, display: true, checked: false },
    { industryID: 8, industryName: 'Construction', count: 50, display: true, checked: false }
  ];
  jobPostInterviewFormGroup: any;
  constructor(
    private fb: FormBuilder,
  ) {
    this.jobPostInterviewFormGroup = this.fb.group({
      jobPostCode: [''],
      startTime: [''],
      round: [''],
      candidateEmail: [''],
      interviewerEmail: [''],
      duration: ['']
    });
  }
  ngOnInit() {
    this.buildForm();
    this.fetchAllCandidate();
  }
  ngAfterViewInit(): void {
    this.toggleablePanel.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel1.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel1.expandIcon = 'pi pi-chevron-up';
    this.toggleablePane2.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePane2.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel3.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel3.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel4.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel4.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel5.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel5.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel6.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel6.expandIcon = 'pi pi-chevron-up';
    this.toggleablePanel7.collapseIcon = 'pi pi-chevron-down';
    this.toggleablePanel7.expandIcon = 'pi pi-chevron-up';
  }
  searchLocation(event: Event) {
    const query = this.locationTemp.toLowerCase();
    this.locationFilterList.forEach(location => {
      location.display = location.cityName.toLowerCase().includes(query);
    });

  }
  searchDepartment(event: any) {
    const searchValue = this.departmentTemp.toLowerCase();
    this.departmentFilterList.forEach((data) => {
      data.display = data.departmentName.toLowerCase().includes(searchValue);
    });
  }
  DepartmentClicked(event: any, department: any) {
    department.checked = event.target.checked;
    console.log('Selected Departments:', this.getSelectedDepartments());
  }
  getSelectedDepartments() {
    return this.departmentFilterList.filter((dept) => dept.checked);
  }
  getCheckedDepartment(departmentID: number): boolean {
    const dept = this.departmentFilterList.find((d) => d.departmentID === departmentID);
    return dept ? dept.checked : false;
  }
  getDepartmentCount(): number {
    return this.departmentFilterList.length;
  }
  buildForm() {
    this.filterForm = this.fb.group({
      searchParameter: [''],
      location: [[]],
      skills: [[]],
      minExp: [0],
      maxExp: [''],
      minSal: [0],
      maxSal: [''],
      currentCompany: [''],
      currentDesignation: [''],
      departmentAndRole: [[]],
      industry: [[]],
      pageOffSet: [1],
      pageSize: [10],
      sortBy: ['Experience_Asc']
    })
  }
  getCheckedLocation(cityID: number): boolean {
    return false;
  }
  locationClicked(event: Event, location: any) {
    console.log('Location clicked:', location);
  }
  getLocationCount(): number {
    return this.locationFilterList.filter(location => location.display).length;
  }
  searchIndustry(event: any) {
    const searchValue = this.industryTemp.toLowerCase();
    this.IndustryFilterList.forEach((data) => {
      data.display = data.industryName.toLowerCase().includes(searchValue);
    });
  }

  getCheckedIndustry(industryID: number): boolean {
    const industry = this.IndustryFilterList.find((d) => d.industryID === industryID);
    return industry ? industry.checked : false;
  }

  IndustryClicked(event: any, industry: any) {
    industry.checked = event.target.checked;
    console.log('Selected Industries:', this.getSelectedIndustries());
  }

  getSelectedIndustries() {
    return this.IndustryFilterList.filter((industry) => industry.checked);
  }

  getIndustryCount(): number {
    return this.IndustryFilterList.length;
  }
  onApplyFilterClick() {
    this.filterForm.get('pageOffSet')?.setValue(1);
    this.filterForm.get('searchParameter')?.setValue(this.filterForm.get('searchParameter')?.value.trim());
  }
  onClearFilterClick() {
    this.buildForm()
    this.filterForm.get('pageOffSet')?.setValue(1)
    this.locationTemp = ''
    this.departmentTemp = ''
    this.industryTemp = ''
    this.searchDepartment('')
    this.searchIndustry('')
  }
  onSelectAll(event: any): void {
    this.candidateList.forEach(data => {
      data.selected = this.selectAllState; 
    });

  }
  onCheckboxChange(data: any) {
    console.log(`${data.name} selection state:`, data.selected);
  
    // Check if "Select All" should be updated
    const allSelected = this.candidateList.every(item => item.selected);
    const noneSelected = this.candidateList.every(item => !item.selected);
  
    if (allSelected) {
      this.selectAllState = true; // All checkboxes are selected
    } else if (noneSelected) {
      this.selectAllState = false; // None of the checkboxes are selected
    } else {
      this.selectAllState = false; // Partial selection
    }
  }

  fetchAllCandidate() {
    // Call API to fetch candidates
    console.log('Fetching candidates...');
  }
  
toggleBlockStatus(): void {
  console.log('Current Status:', this.isBlocked ? 'Blocked' : 'Unblocked');
}

  onPageSizeChange() {
    // Handle page size change
    console.log('Page size changed');
  }

  toggleSelectAll() {
    this.candidateList.forEach(candidate => candidate.checked = this.selectAllChecked);
  }

  redirectTo(candidate: any) {
    console.log('Redirecting to candidate details:', candidate);
  }

  viewContactDetails(candidate: any) {
    console.log('Contact Details:', candidate?.number || 'N/A', candidate?.email || 'N/A');
  }
  onPageChange(event: any) {
    console.log(event) 
    this.first = event.first;
    this.rows = event.rows;

  }
}


