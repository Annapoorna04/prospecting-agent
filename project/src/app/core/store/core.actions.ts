import { createActionGroup, emptyProps, props } from '@ngrx/store';
import { ICurrentUser } from '../interfaces/current-user';

export const coreActions = createActionGroup({
    source: 'core',
    events: {
        'Is Loading': emptyProps(),
        'Show Sidebar': emptyProps(),
        'Logged In User': props<ICurrentUser>()
    }
});