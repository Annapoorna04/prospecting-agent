import { FormControl } from "@angular/forms";

export type ContactUsFormGroup = {
    enquiryID?: number;
    firstName: FormControl<string>;
    lastName: FormControl<string>;
    email: FormControl<string>;
    enquiryMessage: FormControl<string>;
    enquiryDate?: string;
}
