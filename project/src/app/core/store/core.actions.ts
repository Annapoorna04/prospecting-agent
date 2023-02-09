import { createAction, createActionGroup, emptyProps, props } from '@ngrx/store';
import { ICurrentUser } from '../interfaces/current-user';

export const coreActions = createActionGroup({
    source: 'core',
    events: {
        'Is Loading': emptyProps(),
        'Show Sidebar': emptyProps(),
        'Logged In User': props<ICurrentUser>()
    }
});


export const setLoginUserAction = createAction( '[Login Page] Login', props<ICurrentUser>());

export const logOutUserAction = createAction( '[Logout Page] LogOut');
