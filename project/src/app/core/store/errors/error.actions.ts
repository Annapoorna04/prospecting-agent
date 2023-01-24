import { createAction, props } from "@ngrx/store";
import { IError } from "./error.reducer";

export const errorAction = createAction(
    '[Global Errors] Error Action',
    props<IError>()
);