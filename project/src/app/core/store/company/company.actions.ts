import { createAction, props } from "@ngrx/store";
import { ICompany } from "../../interfaces/company";
import { ICompanyBenefit } from "../../../features/company/job-post/models/job-post.model";

export const setCurrentCompanyAction = createAction( '[Company] Set Current Company', props<{company: ICompany}>());

export const setAssociatedCompaniesAction = createAction( '[Company] Set AssociatedCompanies', props<{companies: ICompany[]}>());

export const setAllCompaniesAction = createAction( '[Company] Load All Companies', props<{companies: ICompany[]}>());

export const addCompanyBenefits = createAction('[Company] Add Company Benefits',props<{benefits: ICompanyBenefit[]}>());

export const updateCompanyBenefit = createAction('[Company] Update Company Benefit',props<{benefit: ICompanyBenefit}>());

export const removeCompanyBenefit = createAction('[Company] Remove Company Benefit', props<{benefitId: number}>());