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
    internviewerExternal:   'INTERVIEWER_EXTERNAL' 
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