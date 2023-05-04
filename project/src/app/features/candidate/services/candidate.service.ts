import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { Store, select } from '@ngrx/store';
import { IAppState } from 'src/app/core/store/core.state';
import { ICandidateBasicDetailsFormGroup, ICandidateProfileFormGroup, ICandidateSkillsFormGroup } from '../models/candidate.model';
import { selectCurrentCandidate } from 'src/app/core/store/candidate/candidate.selectors';
import { Observable, combineLatest, map, switchMap } from 'rxjs';
import { ICandidate } from 'src/app/core/interfaces/candidate';
import { selectMasterData } from 'src/app/core/store/master-data/master-data.selectors';
import { IMasterData } from 'src/app/shared/models/master-data.model';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root'
})
export class CandidateService {

  constructor(private store: Store<IAppState>, private http: HttpClient) { }

  candidateProfileFormGroup!: FormGroup<ICandidateProfileFormGroup>;

  createCandidateProfileForm(): Observable<{masterData: IMasterData, candidateProfileFormGroup: FormGroup<ICandidateProfileFormGroup>}> {
    return combineLatest([
      this.store.pipe(select(selectMasterData)),
      this.store.pipe(select(selectCurrentCandidate))
    ]).pipe(
      map(([masterData, candidate]) => {
        console.log('MasterData:', masterData);
        console.log('Current Candidate:', candidate);
        this.candidateProfileFormGroup = new FormGroup({
          basicDetails: this.createCandidateBasicDetailsFormGroup(candidate)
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

  createCandidateBasicDetailsFormGroup(candidate: ICandidate | null): FormGroup<ICandidateBasicDetailsFormGroup> {
    const candidateBasicDetailsFormGroup = new FormGroup({
      identityUserID: new FormControl(candidate?.identityUserID ??'', { nonNullable: true }),
      userID: new FormControl(candidate?.userID ?? 0, { nonNullable: true }),
      profilePhoto: new FormControl('', { nonNullable: true }),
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
      mobile: new FormControl('', {
        validators: [Validators.required],
        nonNullable: true
      }),
      phoneISDCode: new FormControl(0, { nonNullable: true }),
      phone: new FormControl('', { nonNullable: true }),
      address: new FormControl('', {
        validators: [Validators.required],
        nonNullable: true
      }),
      cityID: new FormControl('', {
        validators: [Validators.required],
        nonNullable: true
      }),
      stateID: new FormControl('', {
        validators: [Validators.required],
        nonNullable: true
      }),
      postalCode: new FormControl('', { nonNullable: true }),
      resume: new FormControl('', { nonNullable: true }),
      professionalSummary: new FormControl('', { nonNullable: true }),
      executiveSummary: new FormControl('', { nonNullable: false }),
      gender: new FormControl('', {
        validators: [Validators.required],
        nonNullable: true
      }),
      maritalStatus: new FormControl('', {
        validators: [Validators.required],
        nonNullable: true
      }),
      dateOfBirth: new FormControl('', {
        validators: [Validators.required],
        nonNullable: true
      }),
      language: new FormControl('', {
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

  createProfile(profile: any): Observable<any> {
    console.log('Create Candidate', profile);
    const profileData = {
      userProfileID: 0,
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
      language: profile.basicDetails.language
    };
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
}
