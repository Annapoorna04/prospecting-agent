import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { Store, select } from '@ngrx/store';
import { IAppState } from 'src/app/core/store/core.state';
import { Observable, combineLatest, map } from 'rxjs';
import { IMasterData } from 'src/app/shared/models/master-data.model';
import { IInterviewerBasicDetailsFormGroup } from '../models/interviewer.model';
import { selectMasterData } from 'src/app/core/store/master-data/master-data.selectors';
import { selectCurrentInterviewer } from 'src/app/core/store/interviewer/interviewer.selectors';
import { selectLoggedInUser } from 'src/app/core/store/core.selectors';
import { FormControl, FormGroup, Validators } from '@angular/forms';
import { environment } from 'src/environments/environment';

@Injectable({
  providedIn: 'root'
})
export class InterviewerService {

  constructor(private store: Store<IAppState>, private http: HttpClient) { }

  createInterviewerProfileForm(): Observable<{masterData: IMasterData, interviewerBasicDetailsFormGroup: FormGroup<IInterviewerBasicDetailsFormGroup>}> {
    return combineLatest([
      this.store.pipe(select(selectMasterData)),
      this.store.pipe(select(selectCurrentInterviewer)),
      this.store.pipe(select(selectLoggedInUser))
    ]).pipe(
      map(([masterData, interviewer, currentUser]) => {
        console.log('MasterData:', masterData);
        console.log('Current Interviewer:', interviewer);
        console.log('Current User:', currentUser);
        const basicDetails = new FormGroup({
          userID: new FormControl(currentUser?.userID ?? 0, { nonNullable: true }),
          userProfileID: new FormControl(interviewer?.userProfileID ?? 0, { nonNullable: true }),
          identityUserID: new FormControl(currentUser?.identityUserID ?? '', { nonNullable: true }),
          detailID: new FormControl(interviewer?.detailID ?? 0, { nonNullable: true }),
          profilePhoto: new FormControl('', { nonNullable: true }),
          firstName: new FormControl(interviewer?.firstName ?? '', {
            validators: [Validators.required],
            nonNullable: true
          }),
          lastName: new FormControl(interviewer?.lastname ?? '', {
            validators: [Validators.required],
            nonNullable: true
          }),
          countryID: new FormControl(interviewer?.countryID ?? 0, {
            validators: [Validators.required],
            nonNullable: true
          }),
          email: new FormControl(interviewer?.email ?? '', {
            validators: [Validators.required, Validators.email],
            nonNullable: true
          }),
          mobileISDCode: new FormControl(0, { nonNullable: true }),
          mobile: new FormControl(interviewer?.mobile ?? '', {
            validators: [Validators.required],
            nonNullable: true
          }),
          phoneISDCode: new FormControl(0, { nonNullable: true }),
          phone: new FormControl(interviewer?.phone ?? '', { nonNullable: true }),
          address: new FormControl(interviewer?.address ?? '', {
            validators: [Validators.required],
            nonNullable: true
          }),
          cityID: new FormControl(interviewer?.cityID ?? 0, {
            validators: [Validators.required],
            nonNullable: true
          }),
          stateID: new FormControl(interviewer?.stateID ?? 0, {
            validators: [Validators.required],
            nonNullable: true
          }),
          postalCode: new FormControl(interviewer?.postalCode ?? '', { validators: [Validators.required], nonNullable: true }),
          resume: new FormControl('', { nonNullable: true }),
          professionalSummary: new FormControl(interviewer?.professionalSummary ?? '', {
            validators: [Validators.required],
            nonNullable: true
          }),
          executiveSummary: new FormControl(interviewer?.executiveSummary ?? '', { nonNullable: false }),
          gender: new FormControl(interviewer?.gender ?? '', {
            validators: [Validators.required],
            nonNullable: true
          }),
          maritalStatus: new FormControl(interviewer?.maritalStatus ?? '', {
            validators: [Validators.required],
            nonNullable: true
          }),
          dateOfBirth: new FormControl(interviewer?.dateOfBirth ? new Date(interviewer.dateOfBirth) : undefined, {
            validators: [Validators.required],
            nonNullable: true
          }),
          language: new FormControl(interviewer?.language ? interviewer.language.split(',') : '', {
            validators: [Validators.required],
            nonNullable: true
          })
        });
        return {masterData, interviewerBasicDetailsFormGroup: basicDetails};
      })
    );
  }

  createProfile(profile: any): Observable<any> {
    console.log('Create Candidate', profile);
    const profileData = {
      userProfileID: 0,
      userID: profile.userID,
      identityUserID: profile.identityUserID,
      firstName: profile.firstName,
      lastName: profile.lastName,
      countryID: profile.countryID,
      email: profile.email,
      mobileISDCode: profile.mobileISDCode,
      mobile: profile.mobile,
      phoneISDCode: profile.phoneISDCode,
      phone: profile.phone,
      address: profile.address,
      cityID: profile.cityID,
      stateID: profile.stateID,
      postalCode: profile.postalCode,
      professionalSummary: profile.professionalSummary,
      executiveSummary: profile.executiveSummary,
      gender: profile.gender,
      maritalStatus: profile.maritalStatus,
      dateOfBirth: profile.dateOfBirth,
      language: profile.language
    };
    // const data = {
    //   ...profile.basicDetails,
    //   userProfileID: 0
    // }
    /**
     * TODO
     * Implement Create Candidate Profile API
     */
    return this.http.post<any>(`${environment.aggBaseUrl}/Interviewer/create`, profileData);
  }
}
