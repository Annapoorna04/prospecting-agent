import { createReducer, on } from "@ngrx/store";
import { errorAction } from "./error.actions";

export interface IError {
    name: string;
    message: string;
    url: string | null;
    ok?: boolean;
    status: number;
    statusText: string;
    when: Date;
}

export interface IErrorState {
    errors: IError[];
}

export const initialState: IErrorState = {
    errors: []
};

export const errorReducer = createReducer(
    initialState,
    on(errorAction, (state, props) => {
        return {...state, errors: [...state.errors, props]};
    })
);