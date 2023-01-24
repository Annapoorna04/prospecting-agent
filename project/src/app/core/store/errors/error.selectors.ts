import { createFeatureSelector } from "@ngrx/store";
import { IErrorState } from "./error.reducer";

export const selectErrorState = createFeatureSelector<IErrorState>('error');