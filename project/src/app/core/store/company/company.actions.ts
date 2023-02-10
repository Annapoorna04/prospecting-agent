import { createAction, props } from "@ngrx/store";
import { ICompany } from "../../interfaces/company";

export const setCurrentCompanyAction = createAction( '[Login Page] Current Company', props<{company: ICompany}>());

export const setAssociatedCompaniesAction = createAction( '[Login Page] AssociatedCompanies', props<{companies: ICompany[]}>());

export const setAllCompaniesAction = createAction( '[Load All Companies] Load All Companies', props<{companies: ICompany[]}>());