export interface IUser {
        userID: number;
        identityUserID: string;
        email: string;
        firstName: string;
        lastname: string;
        phone: string;
        mobile: string;
        countryID: number;
        isVerified: boolean;
        containerName: string;
        createdBy: string;
        createdDate: string;
        modifiedDate: string;
        isActive: boolean;
        isDeleted: boolean;
}
export interface IRole {
        roleID: number;
        roleName: string;
        isActive: boolean;
        isDeleted: boolean;
}
export interface ILoginData {
        user: IUser;
        roles: Array<IRole>;
        email: string;
        userType: Array<string>;
        token: string;
        expiration: string;
        isEmailConfirmed: true;
        isTemporaryPassword: false;
  }
  
export interface ITimeRange {
    startTime: string;
    endTime: string;
  }
  export interface IAddUserAvailabilityDayTime {
    day: string;
    availabilityTimeDTO: Array<ITimeRange>;
  }
  export interface IAddUserAvailabilityDateTime {
    date: string;
    availabilityTimeDTO: Array<ITimeRange>;
    weeklyReset: boolean;
  }
  
  export interface ISetAvailability {
    userID: number;
    userAvailabilityDayTime: Array<IAddUserAvailabilityDayTime>;
    userAvailabilityDateTime: Array<IAddUserAvailabilityDateTime>;
    createdBy: string;
    createdDate: string;
    token: string;
  }
  
  export interface IGetAvailability {
    userAvailabilityDayTime?: Array<IAddUserAvailabilityDayTime>;
    userAvailabilityDateTime?: Array<IAddUserAvailabilityDateTime>;
  }