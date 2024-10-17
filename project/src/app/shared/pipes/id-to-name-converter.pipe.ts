import { Pipe, PipeTransform } from '@angular/core';
import { select, Store } from '@ngrx/store';
import { Observable } from 'rxjs';
import { map, take } from 'rxjs/operators';
import { IAppState } from '../../core/store/core.state';
import { selectMasterData } from '../../core/store/master-data/master-data.selectors';


@Pipe({
    name: 'idToNamePipe',
})
export class IDtoNameConverterPipe implements PipeTransform {
    constructor(public store: Store<IAppState>) { }
    transform(value: number | null | undefined, idType: string): Observable<string> {
        let transformedValue = '';
        return this.store.pipe(
            select(selectMasterData),
            map(masterData => {
                if (value) {
                    switch (idType) {
                        case masterIDFields.countryID:
                            transformedValue = masterData?.countries?.find(c => c.countryID === value)?.countryName ?? '';
                            break;
                        case masterIDFields.stateID:
                            transformedValue = masterData?.states?.find(c => c.stateID === value)?.stateName ?? '';
                            break;
                        case masterIDFields.cityID:
                            transformedValue = masterData?.cities?.find(c => c.cityID === value)?.cityName ?? '';
                            break;
                        case masterIDFields.industryID:
                            transformedValue = masterData?.industries?.find(c => c.industryID === value)?.industryName ?? '';
                            break;
                        case masterIDFields.departmentID:
                            transformedValue = masterData?.departments?.find(c => c.departmentID === value)?.departmentName ?? '';
                            break;
                        case masterIDFields.companySizeID:
                            transformedValue = masterData?.companySizes?.find(c => c.companySizeID === value)?.companySizeName ?? '';
                            break;
                        case masterIDFields.companyRevenueID:
                            transformedValue = masterData?.companyRevenues?.find(c => c.companyRevenueID === value)?.companyRevenueName ?? '';
                            break;
                        case masterIDFields.roleID:
                            transformedValue = masterData?.roles?.find(c => c.roleID === value)?.roleName ?? '';
                            break;
                        case masterIDFields.industryRoleID:
                            transformedValue = masterData?.industryRoles?.find(c => c.industryRoleID === value)?.industryRoleName ?? '';
                            break;
                        case masterIDFields.skillID:
                            transformedValue = masterData?.skills?.find(c => c.skillID === value)?.skillName ?? '';
                            break;
                        case masterIDFields.degreeID:
                            transformedValue = masterData?.degrees?.find(c => c.degreeID === value)?.degreeName ?? '';
                            break;
                        case masterIDFields.interviewTypeID:
                            transformedValue = masterData?.interviewTypes?.find(c => c.interviewTypeID === value)?.interviewTypeName ?? '';
                            break;
                        case masterIDFields.jobTypeID:
                            transformedValue = masterData?.jobTypes?.find(c => c.jobTypeID === value)?.jobTypeName ?? '';
                            break;
                        case masterIDFields.notificationID:
                            transformedValue = masterData?.notificationCategory?.find(c => c.id === value)?.categoryName ?? '';
                            break;
                        default:
                            break;
                    }
                }
                return transformedValue;
            }),
            take(1)
        );
    }
}

export const masterIDFields = {
    countryID: 'countryID',
    stateID: 'stateID',
    cityID: 'cityID',
    industryID: 'industryID',
    departmentID: 'departmentID',
    roleID: 'roleID',
    industryRoleID: 'industryRoleID',
    companySizeID: 'companySizeID',
    companyRevenueID: 'companyRevenueID',
    payScalePeriod: 'payScalePeriod',
    skillID: 'skillID',
    degreeID: 'degreeID',
    interviewTypeID: 'interviewTypeID',
    jobTypeID: 'jobTypeID',
    notificationID: 'notificationID'
}