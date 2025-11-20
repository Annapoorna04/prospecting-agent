import { ActionReducer, MetaReducer, INIT, UPDATE } from "@ngrx/store";
import { IAppState } from "./core.state";

export const hydrationMetaReducer = (reducer: ActionReducer<IAppState>): ActionReducer<IAppState> => {
    return (state, action) => {
        try {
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
            }
        } catch (error) {
            // If localStorage is not available (e.g., during SSR), just run the reducer
            console.warn('localStorage not available, skipping hydration:', error);
        }
        return reducer(state, action);
    }
}

export const metaReducer: MetaReducer[] = [hydrationMetaReducer];