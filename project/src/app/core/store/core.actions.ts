import { createAction, createActionGroup, emptyProps, props } from '@ngrx/store';
import { ICurrentUser } from '../interfaces/current-user';
import { pageTypeConstants } from 'src/app/shared/constants/shared.constants';

export const coreActions = createActionGroup({
    source: 'core',
    events: {
        'Is Loading': emptyProps(),
        'Show Sidebar': emptyProps(),
        'Logged In User': props<ICurrentUser>()
    }
});


export const setLoginUserAction = createAction('[Login Page] Login', props<ICurrentUser>());

export const setCurrentSessionAction = createAction('[Login Page] Current Session', props<{ session: string }>());

export const logOutUserAction = createAction('[Logout Page] LogOut');

export const updateUserData = createAction('Login', props<{ updateduser: ICurrentUser }>());
