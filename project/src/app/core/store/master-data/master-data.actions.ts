import { createAction, props } from "@ngrx/store";
import { ICompanyRevenue, ICompanySize, ICountry, IDepartment, IIndustry, IMasterData, IRole, ISkill } from "../../../shared/models/master-data.model";

export const loadCountriesAction = createAction( '[Load Countries] Load Countries', props<{countries: ICountry[]}>());
export const loadIndustriesAction = createAction( '[Load Industries] Load Industries', props<{industries: IIndustry[]}>());
export const loadDepartmentsAction = createAction( '[Load Departments] Load Departments', props<{departments: IDepartment[]}>());
export const loadRolesAction = createAction( '[Load roles] Load roles', props<{roles: IRole[]}>());
export const loadCompanySizesAction = createAction( '[Load companySizes] Load companySizes', props<{companySizes: ICompanySize[]}>());
export const loadRevenuesAction = createAction( '[Load revenues] Load revenues', props<{revenues: ICompanyRevenue[]}>());

export const loadMasterDataAction = createAction( '[Load MasterData] Load MasterData', props<{masterData: IMasterData}>());
export const addSkillsAction = createAction( '[Add Skills] Add Skills', props<{skills: ISkill[]}>());
