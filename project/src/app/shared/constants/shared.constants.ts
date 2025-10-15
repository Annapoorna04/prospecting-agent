export const userRoles: Array<{ roleId: number; role: string }> = [
    { roleId: 1, role: 'SUPER_ADMIN' },
    { roleId: 2, role: 'COMPANY_ADMIN' },
    { roleId: 3, role: 'COMPANY_USER' },
    { roleId: 4, role: 'CANDIDATE' },
    { roleId: 5, role: 'INTERVIEWER_INTERNAL' },
    { roleId: 6, role: 'INTERVIEWER_EXTERNAL' }
];

export const userRoleConstants = {
    superAdmin: 'SUPER_ADMIN',
    companyAdmin: 'COMPANY_ADMIN',
    companyUser: 'COMPANY_USER',
    candidate: 'CANDIDATE',
    interviewerInternal: 'INTERVIEWER_INTERNAL',
    // internviewerExternal:   'INTERVIEWER_EXTERNAL',
    interviewerExternal: 'EXTERNAL_INTERVIEWER',
    hiringManager: 'HIRING_MANAGER',
};

export const MessageConstants = {
    success: 'Success',
    error: 'Error'
}

export const pageTypeConstants = {
    company: 'company',
    candidate: 'candidate',
    interviewer: 'interviewer',
    admin: 'admin',
    superAdmin:'superAdmin'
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

export const SubscriptionPlanConstants = {
    FREE: 'FREE',
    BASIC: 'BASIC',
    PREMIUM: 'PREMIUM',
    PLATINUM: 'PLATINUM',
};

export const SubscriptionPlanDetailsConstants = {
    free: { name: 'FREE', monthly_price: '0', yearly_price: '0', total_creds: '50', free_creds: '0' },
    basic: { name: 'BASIC', monthly_price: '19', yearly_price: '38', total_creds: '250', free_creds: '50' },
    premium: { name: 'PREMIUM', monthly_price: '39', yearly_price: '88', total_creds: '750', free_creds: '750' },
    platinum: { name: 'PLATINUM', monthly_price: '49', yearly_price: '98', total_creds: '2000', free_creds: '2000' }
}

export const ALLOWED_COUNTRIES = ['Canada', 'India', 'United States', 'United Arab Emirates'];

// Mapping of country names to their IDs (from database)
export const COUNTRY_NAME_TO_ID_MAP: { [key: string]: number } = {
  'Canada': 39,
  'India': 101,
  'United States': 233,
  'United States of America': 233,
  'United Arab Emirates': 231
};