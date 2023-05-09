export const userRoles: Array<{roleId: number; role: string}> = [
    { roleId: 1, role: 'SUPER_ADMIN' },
    { roleId: 2, role: 'COMPANY_ADMIN' },
    { roleId: 3, role: 'COMPANY_USER' },
    { roleId: 4, role: 'CANDIDATE' },
    { roleId: 5, role: 'INTERVIEWER_INTERNAL' },
    { roleId: 6, role: 'INTERVIEWER_EXTERNAL' }
];

export const userRoleConstants = {
    superAdmin:     'SUPER_ADMIN',
    companyAdmin:   'COMPANY_ADMIN',
    companyUser:    'COMPANY_USER',
    candidate:      'CANDIDATE',
    interviewerInternal:    'INTERVIEWER_INTERNAL',
    // internviewerExternal:   'INTERVIEWER_EXTERNAL',
    internviewerExternal:   'EXTERNAL_INTERVIEWER' 
};

export const MessageConstants = {
    success: 'Success',
    error: 'Error'
}

export const pageTypeConstants = {
    company: 'company',
    candidate: 'candidate',
    interviewer: 'interviewer',
    admin: 'admin'
}

export const invitationStatus = {
    expired: 'Expired',
    consumed: 'Consumed'
}

export const roles = {
    company: ['SUPER_ADMIN', 'COMPANY_ADMIN', 'COMPANY_USER'],
    candidate: ['SUPER_ADMIN', 'CANDIDATE'],
    interviewer: ['SUPER_ADMIN', 'INTERVIEWER_INTERNAL', 'INTERVIEWER_EXTERNAL']
};