import { ActionReducer, MetaReducer, INIT, UPDATE } from "@ngrx/store";
import { IAppState } from "./core.state";

export const hydrationMetaReducer = (reducer: ActionReducer<IAppState>): ActionReducer<IAppState> => {
    return (state, action) => {
        if (typeof window !== 'undefined' && window.localStorage) {
            if (action.type === INIT || action.type === UPDATE) {
                const storageValue = localStorage.getItem("hiperbrains-state");
                if (storageValue && storageValue !== 'undefined' && storageValue !== 'null') {
                    try {
                        const parsed = JSON.parse(storageValue);
                        return parsed;
                    } catch (error) {
                        console.warn('Failed to parse stored state:', error);
                        localStorage.removeItem("hiperbrains-state");
                    }
                }
            }
            const nextState = reducer(state, action);
            localStorage.setItem("hiperbrains-state", JSON.stringify(nextState));
            return nextState;

            
        } else {
            return reducer(state, action);
        }
    }
}

export const metaReducer: MetaReducer[] = [hydrationMetaReducer];