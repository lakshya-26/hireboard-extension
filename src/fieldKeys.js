/**
 * Normalized prefill keys and the heuristics used to detect them in arbitrary forms.
 * `match` is checked against an input's combined signature: id, name, autocomplete,
 * placeholder, label text, aria-label.
 */
export const FIELD_KEYS = [
  {
    key: 'fullName',
    label: 'Full name',
    valueType: 'text',
    match: ['fullname', 'full-name', 'full_name', 'your name', 'name', 'applicant name'],
    autocomplete: ['name', 'given-name'],
  },
  {
    key: 'firstName',
    label: 'First name',
    valueType: 'text',
    match: ['first name', 'firstname', 'first-name', 'given name', 'givenname'],
    autocomplete: ['given-name'],
  },
  {
    key: 'lastName',
    label: 'Last name',
    valueType: 'text',
    match: ['last name', 'lastname', 'last-name', 'family name', 'surname'],
    autocomplete: ['family-name'],
  },
  {
    key: 'email',
    label: 'Email',
    valueType: 'email',
    match: ['email', 'e-mail', 'email address'],
    autocomplete: ['email'],
  },
  {
    key: 'phone',
    label: 'Phone',
    valueType: 'tel',
    match: ['phone', 'mobile', 'contact number', 'telephone'],
    autocomplete: ['tel'],
  },
  {
    key: 'linkedinUrl',
    label: 'LinkedIn URL',
    valueType: 'url',
    match: ['linkedin'],
  },
  {
    key: 'githubUrl',
    label: 'GitHub URL',
    valueType: 'url',
    match: ['github'],
  },
  {
    key: 'portfolioUrl',
    label: 'Portfolio / Website',
    valueType: 'url',
    match: ['portfolio', 'website', 'personal site', 'blog'],
  },
  {
    key: 'currentCompany',
    label: 'Current company',
    valueType: 'text',
    match: ['current company', 'employer', 'company name', 'organization'],
    autocomplete: ['organization'],
  },
  {
    key: 'currentRole',
    label: 'Current role',
    valueType: 'text',
    match: ['current role', 'current title', 'job title', 'designation', 'position'],
    autocomplete: ['organization-title'],
  },
  {
    key: 'yearsOfExperience',
    label: 'Years of experience',
    valueType: 'number',
    match: ['years of experience', 'years experience', 'yoe', 'experience years'],
  },
  {
    key: 'location',
    label: 'Location',
    valueType: 'text',
    match: ['city', 'location', 'where do you live', 'address'],
    autocomplete: ['address-level2', 'street-address'],
  },
  {
    key: 'noticePeriod',
    label: 'Notice period',
    valueType: 'text',
    match: ['notice period', 'availability', 'when can you start'],
  },
  {
    key: 'salaryExpectation',
    label: 'Salary expectation',
    valueType: 'text',
    match: ['salary expectation', 'expected salary', 'compensation expectation'],
  },
  {
    key: 'workAuthorization',
    label: 'Work authorization',
    valueType: 'text',
    match: ['work authorization', 'authorized to work', 'right to work', 'sponsorship'],
  },
  {
    key: 'requireSponsorship',
    label: 'Require sponsorship',
    valueType: 'select',
    match: ['require sponsorship', 'visa sponsorship', 'sponsor'],
  },
  {
    key: 'willingToRelocate',
    label: 'Willing to relocate',
    valueType: 'select',
    match: ['willing to relocate', 'relocation'],
  },
  {
    key: 'gender',
    label: 'Gender',
    valueType: 'select',
    match: ['gender'],
  },
  {
    key: 'pronouns',
    label: 'Pronouns',
    valueType: 'text',
    match: ['pronouns', 'preferred pronouns'],
  },
  {
    key: 'ethnicity',
    label: 'Ethnicity / Race',
    valueType: 'select',
    match: ['ethnicity', 'race'],
  },
  {
    key: 'veteranStatus',
    label: 'Veteran status',
    valueType: 'select',
    match: ['veteran'],
  },
  {
    key: 'disabilityStatus',
    label: 'Disability status',
    valueType: 'select',
    match: ['disability', 'disabled'],
  },
];

const FIELD_KEYS_BY_KEY = Object.fromEntries(FIELD_KEYS.map((f) => [f.key, f]));

export function getFieldDefinition(key) {
  return FIELD_KEYS_BY_KEY[key] || null;
}

export function detectKeyForSignature(signature) {
  const haystack = String(signature || '').toLowerCase();
  if (!haystack) return null;

  for (const def of FIELD_KEYS) {
    if (Array.isArray(def.autocomplete)) {
      for (const ac of def.autocomplete) {
        if (haystack.includes(`autocomplete:${ac}`)) return def.key;
      }
    }
  }

  for (const def of FIELD_KEYS) {
    for (const token of def.match) {
      if (haystack.includes(token)) return def.key;
    }
  }
  return null;
}
