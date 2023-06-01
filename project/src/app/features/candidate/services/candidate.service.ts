import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Store, select } from '@ngrx/store';
import { IAppState } from 'src/app/core/store/core.state';
import { ICandidateBasicDetailsFormGroup, ICandidateProfileFormGroup, ICandidateSkillsFormGroup, ICandidateEmploymentsFormGroup } from '../models/candidate.model';
import { selectCurrentCandidate } from 'src/app/core/store/candidate/candidate.selectors';
import { Observable, combineLatest, map, switchMap, take } from 'rxjs';
import { ICandidate } from 'src/app/core/interfaces/candidate';
import { selectMasterData } from 'src/app/core/store/master-data/master-data.selectors';
import { IMasterData } from 'src/app/shared/models/master-data.model';
import { environment } from 'src/environments/environment';
import { selectLoggedInUser } from 'src/app/core/store/core.selectors';
import { ICurrentUser } from 'src/app/core/interfaces/current-user';

@Injectable({
  providedIn: 'root'
})
export class CandidateService {

  constructor(private store: Store<IAppState>, private http: HttpClient) { }

  candidateProfileFormGroup!: FormGroup<ICandidateProfileFormGroup>;

  createCandidateProfileForm(): Observable<{masterData: IMasterData, candidateProfileFormGroup: FormGroup<ICandidateProfileFormGroup>}> {
    return combineLatest([
      this.store.pipe(select(selectMasterData)),
      this.store.pipe(select(selectCurrentCandidate)),
      this.store.pipe(select(selectLoggedInUser))
    ]).pipe(
      map(([masterData, candidate, currentUser]) => {
        console.log('MasterData:', masterData);
        console.log('Current Candidate:', candidate);
        console.log('Current User:', currentUser);
        this.candidateProfileFormGroup = new FormGroup({
          basicDetails: this.createCandidateBasicDetailsFormGroup(currentUser, candidate)
        });
        return {masterData, candidateProfileFormGroup: this.candidateProfileFormGroup};
      })
    );
    // return this.store.pipe(
    //   select(selectCurrentCandidate),
    //   map(candidate => {
    //     console.log("Current Candidate:", candidate);
    //     const candidateProfileFormGroup: FormGroup<ICandidateProfileFormGroup> = new FormGroup({
    //       basicDetails: this.createCandidateBasicDetailsFormGroup(candidate)
    //     });
    //     return candidateProfileFormGroup;
    //   }));
  }

  updateCandidateProfileForm(): Observable<{masterData: IMasterData, candidate: ICandidate | null, currentUser: ICurrentUser | null, candidateProfileFormGroup: FormGroup<ICandidateBasicDetailsFormGroup>}> {
    return combineLatest([
      this.store.pipe(select(selectMasterData)),
      this.store.pipe(select(selectCurrentCandidate)),
      this.store.pipe(select(selectLoggedInUser))
    ]).pipe(
      map(([masterData, candidate, currentUser]) => {
        console.log('MasterData:', masterData);
        console.log('Candidate:', candidate);
        console.log('Current User:', currentUser);
        return {
          masterData,
          candidate,
          currentUser,
          candidateProfileFormGroup: this.createCandidateBasicDetailsFormGroup(currentUser, candidate)
        }
      })
    );
  }

  createCandidateBasicDetailsFormGroup(user: ICurrentUser | null,candidate: ICandidate | null): FormGroup<ICandidateBasicDetailsFormGroup> {
    const candidateBasicDetailsFormGroup = new FormGroup({
      identityUserID: new FormControl(user?.identityUserID ?? '', { nonNullable: true }),
      userID: new FormControl(user?.userID ?? 0, { nonNullable: true }),
      userProfileID: new FormControl(candidate?.userProfileID ?? 0, { nonNullable: true }),
      detailID: new FormControl(candidate?.detailID ?? 0, { nonNullable: true }),
      profilePhoto: new FormControl(candidate?.profilePhoto ?? '', { nonNullable: true }),
      firstName: new FormControl(candidate?.firstName ?? '', {
        validators: [Validators.required],
        nonNullable: true
      }),
      lastName: new FormControl(candidate?.lastName ?? '', {
        validators: [Validators.required],
        nonNullable: true
      }),
      countryID: new FormControl(candidate?.countryID ?? '', {
        validators: [Validators.required],
        nonNullable: true
      }),
      email: new FormControl(candidate?.email ?? '', {
        validators: [Validators.required, Validators.email],
        nonNullable: true
      }),
      mobileISDCode: new FormControl(0, { nonNullable: true }),
      mobile: new FormControl(candidate?.mobile ?? '', {
        validators: [Validators.required],
        nonNullable: true
      }),
      phoneISDCode: new FormControl(0, { nonNullable: true }),
      phone: new FormControl(candidate?.phone ?? '', { nonNullable: true }),
      address: new FormControl(candidate?.address ?? '', {
        // validators: [Validators.required],
        nonNullable: true
      }),
      cityID: new FormControl(candidate?.cityID ?? '', {
        validators: [Validators.required],
        nonNullable: true
      }),
      stateID: new FormControl(candidate?.stateID ?? '', {
        validators: [Validators.required],
        nonNullable: true
      }),
      postalCode: new FormControl(candidate?.postalCode ?? '', { nonNullable: true }),
      resume: new FormControl(candidate?.resume ?? '', {validators: [Validators.required], nonNullable: true }),
      professionalSummary: new FormControl(candidate?.professionalSummary ?? '', { validators: [Validators.required], nonNullable: true }),
      executiveSummary: new FormControl(candidate?.executiveSummary ?? '', { nonNullable: false }),
      gender: new FormControl(candidate?.gender ?? '', {
        validators: [Validators.required],
        nonNullable: true
      }),
      maritalStatus: new FormControl(candidate?.maritalStatus ?? '', {
        nonNullable: true
      }),
      dateOfBirth: new FormControl(candidate?.dateOfBirth ? new Date(candidate.dateOfBirth) : undefined, {
        validators: [Validators.required],
        nonNullable: true
      }),
      language: new FormControl(candidate?.language ? candidate.language.split(',') : '', {
        validators: [Validators.required],
        nonNullable: true
      })
    });
    return candidateBasicDetailsFormGroup;
  }

  createSkillsFormGroup(userProfileID: number): FormGroup<ICandidateSkillsFormGroup> {
    const skillsFormGroup = new FormGroup({
      userProfileID: new FormControl(userProfileID ?? 0, { nonNullable: true }),
      skillID: new FormControl(0, { nonNullable: true }),
      yearsOfExperience: new FormControl(0, { nonNullable: true })
    });
    return skillsFormGroup;
  }

  createEmploymentFormGrup(): FormGroup<ICandidateEmploymentsFormGroup> {
    const employmentFormGroup = new FormGroup({
      userProfileID: new FormControl(0, { nonNullable: true }),
      userEmploymentID: new FormControl(0, { nonNullable: true }),
      companyName: new FormControl('', { nonNullable: true }),
      jobTitle: new FormControl('', { nonNullable: true }),
      employmentType: new FormControl('', { nonNullable: true }),
      locationCity: new FormControl('', { nonNullable: true }),
      isWorkingCurrently: new FormControl(false, { nonNullable: true }),
      startDate: new FormControl('', { nonNullable: true }),
      endDate: new FormControl('', { nonNullable: true }),
      industryID: new FormControl(0, { nonNullable: true }),
      noticePeriod: new FormControl(0, { nonNullable: true }),
      isBuyoutAvailable: new FormControl(false, { nonNullable: true }),
      jobDescription: new FormControl('', { nonNullable: true }),
      media: new FormControl('', { nonNullable: false }),
    });

    return employmentFormGroup;
  }

  getProfileData(profile:any){
    const profileData = {
      userProfileID: profile.basicDetails.userProfileID ?? 0 ,
      userID: profile.basicDetails.userID,
      identityUserID: profile.basicDetails.identityUserID,
      firstName: profile.basicDetails.firstName,
      lastName: profile.basicDetails.lastName,
      countryID: profile.basicDetails.countryID,
      email: profile.basicDetails.email,
      mobileISDCode: profile.basicDetails.mobileISDCode,
      mobile: profile.basicDetails.mobile,
      phoneISDCode: profile.basicDetails.phoneISDCode,
      phone: profile.basicDetails.phone,
      address: profile.basicDetails.address,
      cityID: profile.basicDetails.cityID,
      stateID: profile.basicDetails.stateID,
      postalCode: profile.basicDetails.postalCode,
      professionalSummary: profile.basicDetails.professionalSummary,
      executiveSummary: profile.basicDetails.executiveSummary,
      gender: profile.basicDetails.gender,
      maritalStatus: profile.basicDetails.maritalStatus,
      dateOfBirth: profile.basicDetails.dateOfBirth,
      language: '',
      detailID : profile.basicDetails.detailID ?? 0,
      profilePhoto: profile.basicDetails.profilePhoto,
      resume: (typeof profile.basicDetails.resume === 'string' || profile.basicDetails.resume instanceof String) 
       ? profile.basicDetails.resume : ''
    };
    return profileData;
  }

  createProfile(profile: any): Observable<any> {
    console.log('Create Candidate', profile);
    const profileData = this.getProfileData(profile);
    // const data = {
    //   ...profile.basicDetails,
    //   userProfileID: 0
    // }
    /**
     * TODO
     * Implement Create Candidate Profile API
     */
    return this.http.post<any>(`${environment.aggBaseUrl}/Candidate/create`, profileData);
  }

  updateCandidateProfile(profile: any): Observable<any> {
    const profileData = {
      ...profile,
      dateOfBirth: profile.dateOfBirth?.toISOString(),
      lastname: profile.lastName,
      language: ''
    }
    console.log('Update Candidate Profile:', profileData);
    return this.http.put<any>(`${environment.aggBaseUrl}/Candidate/update`, profileData);
  }

  uploadProfilePhoto(profileID: number, files: any): Observable<any> {
    let url = `${environment.aggBaseUrl}/Candidate/uploadProfilePhoto?detailId=${profileID}`;
    const formData = new FormData();
    formData.append('file', files[0]);
    return this.http.put(url, formData);
    // return this.http.put<any>(`${environment.aggBaseUrl}/Candidate/uploadProfilePhoto?detailId=${profileID}`, profilePhoto);
  }

  uploadResume(profileID: number, files: any): Observable<any> {
    let url = `${environment.aggBaseUrl}/Candidate/uploadresume?detailId=${profileID}`;
    const formData = new FormData();
    formData.append('file', files[0]);
    return this.http.put(url, formData);
    // return this.http.put<any>(`${environment.aggBaseUrl}/Candidate/uploadresume?detailId=${profileID}`, resume);
  }

  createUserSkills(skills: any): Observable<any> {
    return this.http.post<any>(`${environment.aggBaseUrl}/Candidate/createskills`, skills);
  }
  
  createUserEmployments(employments: any[]): Observable<any> {
    return this.http.post(`${environment.aggBaseUrl}/Candidate/createemployments`, employments);
  }

  updateProfile(profile: any): Observable<any> {
    console.log('Create Candidate', profile);
    const profileData = this.getProfileData(profile);
    return this.http.put<any>(`${environment.aggBaseUrl}/Candidate/update`, profileData);
  }

}
