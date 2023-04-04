import { FormControl } from "@angular/forms";

export interface IInviteCandidateFormGroup {
    firstName: FormControl<string>;
    lastName: FormControl<string>;
    email: FormControl<string>;
    userType: FormControl<string>,
    status: FormControl<string>,
}
