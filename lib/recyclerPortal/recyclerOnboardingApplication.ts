export type RecyclerApplicationFieldType =
  | 'text'
  | 'email'
  | 'tel'
  | 'url'
  | 'date'
  | 'select'
  | 'textarea'
  | 'checkboxes';

export type RecyclerApplicationField = {
  name: string;
  label: string;
  type: RecyclerApplicationFieldType;
  options?: readonly string[];
  helper?: string;
  required?: boolean;
};

export type RecyclerApplicationSection = {
  id: string;
  title: string;
  description?: string;
  fields: readonly RecyclerApplicationField[];
};

export type RecyclerApplicationValue = string | string[];
export type RecyclerOnboardingApplication = Record<string, RecyclerApplicationValue>;

export const RECYCLER_WASTE_CATEGORIES = [
  'Plastic waste / plastic packaging',
  'E-waste',
  'Battery waste',
  'Waste tyres',
  'Used oil',
  'Other regulated waste',
] as const;

export const RECYCLER_APPLICATION_DECLARATIONS = [
  'The information is provided for EPR Compass recycler onboarding and due-diligence.',
  'Separate declarations, undertakings, and consents may be requested during onboarding.',
  'I will promptly report material changes to registrations, consents, facility details, or authorised contacts.',
  'I understand that EPR Compass may request clarification or further documents and that submission does not guarantee approval, verification, or activation.',
  'I am authorised to submit this application and supporting information for the entity.',
] as const;

export const RECYCLER_SUPPORTING_DOCUMENTS = [
  'Company / firm / proprietor PAN',
  'GST registration certificate, if applicable',
  'Certificate of Incorporation / Partnership Deed / LLP Agreement / ownership proof',
  'Authorised signatory identity proof, where legally required',
  'Board resolution / authorisation letter / power of attorney, as applicable',
  'Registered office address proof',
  'Processing facility address proof',
  'Recent electricity bill or other utility proof',
  'Cancelled cheque / bank certificate',
  'Factory licence, where applicable',
  'Consent to Establish (CTE), where applicable',
  'Consent to Operate (CTO), where applicable',
  'CPCB / SPCB / PCC registration or authorisation',
  'Environmental clearance, if applicable',
  'Fire NOC / fire safety approval, where applicable',
  'Recent facility photographs and location details',
  'Plant and machinery list / installed capacity details',
  'Process flowchart and facility layout',
  'Production, procurement, stock, sales, and dispatch records',
  'Annual returns and filing acknowledgements, as applicable',
  'Other supporting document',
] as const;

const entityTypes = ['Company', 'LLP', 'Partnership Firm', 'Proprietorship', 'Other'] as const;
const gstStatuses = ['Registered', 'Not registered', 'Not applicable'] as const;
const ownershipTypes = ['Owned', 'Leased', 'Rented', 'Other'] as const;
const facilityRoles = ['Recycler', 'Processor', 'Other'] as const;
const authorities = ['CPCB', 'SPCB', 'PCC', 'Other'] as const;
const accountTypes = ['Current', 'Savings', 'Other'] as const;
const bankProofTypes = ['Cancelled cheque', 'Bank certificate', 'Other'] as const;
const authorityBases = ['Board resolution', 'Authorisation letter', 'Power of attorney', 'Other'] as const;
const documentTypes = ['PAN', 'Aadhaar / other government ID', 'Passport', 'Other'] as const;
const responsibilities = [
  'Regulatory filings',
  'Licence / consent renewals',
  'EPR portal updates',
  'Document updates',
  'Other',
] as const;
const regulatoryDisclosureOptions = ['No', 'Yes'] as const;

export const RECYCLER_ONBOARDING_SECTIONS: readonly RecyclerApplicationSection[] = [
  {
    id: 'entity',
    title: 'A. Entity / business details',
    fields: [
      { name: 'legalEntityName', label: 'Legal name of entity', type: 'text', required: true },
      { name: 'tradeName', label: 'Trade name / brand name', type: 'text' },
      { name: 'constitution', label: 'Constitution of entity', type: 'select', options: entityTypes, required: true },
      { name: 'constitutionOther', label: 'Other constitution type', type: 'text' },
      { name: 'incorporationDate', label: 'Date of incorporation / commencement', type: 'date' },
      { name: 'registrationNumber', label: 'CIN / LLPIN / firm registration number', type: 'text', helper: 'Enter N/A if not applicable.' },
      { name: 'entityPan', label: 'PAN of entity', type: 'text', helper: 'This is restricted to the applicant and authorised EPR Compass reviewers.' },
      { name: 'gstStatus', label: 'GST registration status', type: 'select', options: gstStatuses },
      { name: 'gstin', label: 'GSTIN', type: 'text' },
      { name: 'website', label: 'Website (if any)', type: 'url' },
      { name: 'principalBusinessActivity', label: 'Principal business activity', type: 'textarea' },
    ],
  },
  {
    id: 'office-contact',
    title: 'B. Registered office and contact details',
    fields: [
      { name: 'registeredOfficeAddress', label: 'Registered office address', type: 'textarea', required: true },
      { name: 'correspondenceSameAsRegistered', label: 'Correspondence address', type: 'select', options: ['Same as registered office', 'Different address'], required: true },
      { name: 'correspondenceAddress', label: 'Correspondence address (if different)', type: 'textarea' },
      { name: 'officialEmail', label: 'Official email address', type: 'email', required: true },
      { name: 'contactNumber', label: 'Contact number', type: 'tel', required: true, helper: 'Include country or area code where applicable.' },
    ],
  },
  {
    id: 'facility',
    title: 'C. Recycling facility details',
    fields: [
      { name: 'facilityName', label: 'Name of facility / unit', type: 'text', required: true },
      { name: 'facilityAddress', label: 'Complete facility address', type: 'textarea', required: true },
      { name: 'ownershipStatus', label: 'Facility ownership / occupancy', type: 'select', options: ownershipTypes, required: true },
      { name: 'ownershipOther', label: 'Other ownership / occupancy details', type: 'text' },
      { name: 'facilityCommencementDate', label: 'Facility commencement date', type: 'date' },
      { name: 'facilityContactName', label: 'Facility contact person', type: 'text' },
      { name: 'facilityContactDesignation', label: 'Facility contact designation', type: 'text' },
      { name: 'facilityContactPhone', label: 'Facility contact phone', type: 'tel' },
      { name: 'facilityContactEmail', label: 'Facility contact email', type: 'email' },
      { name: 'facilityLatitude', label: 'Latitude (if available)', type: 'text' },
      { name: 'facilityLongitude', label: 'Longitude (if available)', type: 'text' },
    ],
  },
  {
    id: 'regulatory',
    title: 'D. Waste categories and regulatory details',
    description: 'Choose every applicable category. Do not enter portal passwords.',
    fields: [
      { name: 'wasteCategories', label: 'Waste categories handled', type: 'checkboxes', options: RECYCLER_WASTE_CATEGORIES, required: true },
      { name: 'otherWasteCategory', label: 'Other regulated waste (specify)', type: 'text' },
      { name: 'facilityRoles', label: 'Role / activity of facility', type: 'checkboxes', options: facilityRoles, required: true },
      { name: 'otherFacilityRole', label: 'Other facility role (specify)', type: 'text' },
      { name: 'regulatoryAuthorities', label: 'Regulatory authority', type: 'checkboxes', options: authorities, required: true },
      { name: 'otherAuthority', label: 'Other authority (specify)', type: 'text' },
      { name: 'registrationsAuthorisations', label: 'Registration / authorisation numbers', type: 'textarea', helper: 'Add separate details for each applicable category. Enter N/A if none apply.' },
      { name: 'registrationIssueDate', label: 'Registration issue date', type: 'date' },
      { name: 'registrationExpiryDate', label: 'Registration validity / expiry', type: 'date' },
      { name: 'cteDetails', label: 'Consent to Establish (CTE) details', type: 'textarea', helper: 'Include number, issuing authority, date, and validity where applicable.' },
      { name: 'ctoDetails', label: 'Consent to Operate (CTO) details', type: 'textarea', helper: 'Include number, issuing authority, date, and validity where applicable.' },
      { name: 'otherApprovals', label: 'Other approvals / permissions', type: 'textarea', helper: 'For example: factory licence, environmental clearance, or Fire NOC.' },
      { name: 'regulatoryPortalName', label: 'Regulatory portal name', type: 'text' },
      { name: 'regulatoryPortalId', label: 'Registered ID / username (never enter a password)', type: 'text' },
    ],
  },
  {
    id: 'operations',
    title: 'E. Operational and technical particulars',
    fields: [
      { name: 'installedCapacity', label: 'Installed processing capacity', type: 'text', required: true, helper: 'Include quantity, unit, and category where relevant (for example, MT per annum).' },
      { name: 'actualProcessingCapacity', label: 'Actual processing capacity', type: 'text', helper: 'Include quantity and the period to which it relates.' },
      { name: 'wasteTypesGrades', label: 'Types / grades of waste accepted', type: 'textarea' },
      { name: 'processingTechnology', label: 'Processing method / technology', type: 'textarea' },
      { name: 'finishedProducts', label: 'Finished products / recovered materials', type: 'textarea' },
      { name: 'plantMachinery', label: 'Plant and machinery', type: 'textarea', helper: 'Add make, model, and capacity where available; attach a detailed list if needed.' },
      { name: 'operationalRecords', label: 'Operational records available', type: 'checkboxes', options: ['Production records', 'Procurement records', 'Stock register', 'Sales / dispatch records', 'Annual returns'] },
    ],
  },
  {
    id: 'bank',
    title: 'F. Bank details',
    description: 'This section is optional and visible only to the applicant and authorised EPR Compass reviewers.',
    fields: [
      { name: 'accountHolder', label: 'Name of account holder', type: 'text', helper: 'Should correspond with the applicant entity, as applicable.' },
      { name: 'bankBranch', label: 'Bank and branch', type: 'text' },
      { name: 'accountNumber', label: 'Account number', type: 'text', helper: 'Do not include bank details in public profile content.' },
      { name: 'ifsc', label: 'IFSC', type: 'text' },
      { name: 'accountType', label: 'Account type', type: 'select', options: accountTypes },
      { name: 'bankProofType', label: 'Bank proof attached', type: 'select', options: bankProofTypes },
    ],
  },
  {
    id: 'signatory',
    title: 'G. Authorised signatory details',
    fields: [
      { name: 'signatoryName', label: 'Name of authorised signatory', type: 'text', required: true },
      { name: 'signatoryDesignation', label: 'Designation', type: 'text', required: true },
      { name: 'authorityBasis', label: 'Authority basis', type: 'checkboxes', options: authorityBases },
      { name: 'otherAuthorityBasis', label: 'Other authority basis', type: 'text' },
      { name: 'signatoryEmail', label: 'Email address', type: 'email', required: true },
      { name: 'signatoryMobile', label: 'Mobile number', type: 'tel', required: true },
      { name: 'identityProofType', label: 'PAN / identity proof document type', type: 'select', options: documentTypes, helper: 'Attach only where legally required.' },
      { name: 'identityProofLastFour', label: 'Last four characters only', type: 'text', helper: 'Do not enter a full identity document number here.' },
    ],
  },
  {
    id: 'compliance-contact',
    title: 'H. Ongoing compliance contact',
    fields: [
      { name: 'complianceContactName', label: 'Compliance representative name', type: 'text' },
      { name: 'complianceContactDesignation', label: 'Designation / department', type: 'text' },
      { name: 'complianceContactEmail', label: 'Official email', type: 'email' },
      { name: 'complianceContactPhone', label: 'Official phone', type: 'tel' },
      { name: 'complianceResponsibilities', label: 'Responsibility', type: 'checkboxes', options: responsibilities },
      { name: 'alternateContactName', label: 'Alternate contact name', type: 'text' },
      { name: 'alternateContactDesignation', label: 'Alternate contact designation', type: 'text' },
      { name: 'alternateContactEmail', label: 'Alternate contact email', type: 'email' },
      { name: 'alternateContactPhone', label: 'Alternate contact phone', type: 'tel' },
    ],
  },
  {
    id: 'regulatory-disclosure',
    title: 'I. Regulatory status disclosure',
    description: 'Disclose any suspension, show-cause notice, cancellation, restriction, or other material communication affecting the relevant registration, consent, or authorisation.',
    fields: [
      { name: 'regulatoryStatusDisclosure', label: 'Has the applicant / facility received a material regulatory communication?', type: 'select', options: regulatoryDisclosureOptions, required: true },
      { name: 'disclosureAuthorityReference', label: 'Authority and reference number', type: 'text' },
      { name: 'disclosureDateNature', label: 'Date and nature of communication', type: 'textarea' },
      { name: 'disclosureCurrentStatus', label: 'Current status / response filed', type: 'textarea' },
      { name: 'disclosureFurtherDetails', label: 'Further details / attachment reference', type: 'textarea' },
    ],
  },
  {
    id: 'documents',
    title: 'J. Documents enclosed',
    description: 'The document checklist varies by entity type, facility, waste category, and applicable law. Tick only the documents you are submitting, then upload them in My Documents.',
    fields: [
      { name: 'enclosedDocuments', label: 'Documents being submitted', type: 'checkboxes', options: RECYCLER_SUPPORTING_DOCUMENTS },
    ],
  },
  {
    id: 'acknowledgement',
    title: 'K. Applicant acknowledgement',
    description: 'Confirm each statement, then enter the authorised signatory details. This application does not itself approve or activate the recycler account.',
    fields: [
      { name: 'declarations', label: 'I / we confirm', type: 'checkboxes', options: RECYCLER_APPLICATION_DECLARATIONS, required: true },
      { name: 'acknowledgementName', label: 'Name of authorised signatory', type: 'text', required: true },
      { name: 'acknowledgementDesignation', label: 'Designation', type: 'text', required: true },
      { name: 'acknowledgementEntity', label: 'For and on behalf of (entity)', type: 'text', required: true },
      { name: 'acknowledgementPlace', label: 'Place', type: 'text', required: true },
      { name: 'acknowledgementDate', label: 'Date', type: 'date', required: true },
      { name: 'signatureAndSeal', label: 'Type the authorised signatory name as acknowledgement', type: 'text', required: true, helper: 'A separate signature and entity seal may be requested during review.' },
    ],
  },
];

const fields = RECYCLER_ONBOARDING_SECTIONS.flatMap(section => section.fields);

export function createEmptyRecyclerOnboardingApplication(): RecyclerOnboardingApplication {
  return Object.fromEntries(fields.map(field => [field.name, field.type === 'checkboxes' ? [] : ''])) as RecyclerOnboardingApplication;
}

export function sanitizeRecyclerOnboardingApplication(value: unknown): RecyclerOnboardingApplication {
  const source = value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const result = createEmptyRecyclerOnboardingApplication();

  for (const field of fields) {
    const current = source[field.name];
    if (field.type === 'checkboxes') {
      const allowed = new Set(field.options ?? []);
      result[field.name] = Array.isArray(current)
        ? [...new Set(current.filter((item): item is string => typeof item === 'string' && allowed.has(item)))]
        : [];
    } else {
      result[field.name] = typeof current === 'string' ? current.trim().slice(0, field.type === 'textarea' ? 4000 : 500) : '';
    }
  }

  return result;
}

export function getRecyclerOnboardingProgress(value: unknown) {
  const application = sanitizeRecyclerOnboardingApplication(value);
  const required = fields.filter(field => field.required).map(field => field.name);
  if (application.constitution === 'Other') required.push('constitutionOther');
  if (application.gstStatus === 'Registered') required.push('gstin');
  if (application.correspondenceSameAsRegistered === 'Different address') required.push('correspondenceAddress');
  if (application.ownershipStatus === 'Other') required.push('ownershipOther');
  if (application.wasteCategories.includes('Other regulated waste')) required.push('otherWasteCategory');
  if (application.facilityRoles.includes('Other')) required.push('otherFacilityRole');
  if (application.regulatoryAuthorities.includes('Other')) required.push('otherAuthority');
  if (application.regulatoryStatusDisclosure === 'Yes') {
    required.push('disclosureAuthorityReference', 'disclosureDateNature', 'disclosureCurrentStatus');
  }

  const uniqueRequired = [...new Set(required)];
  const completed = uniqueRequired.filter(name => {
    const current = application[name];
    if (name === 'declarations') {
      const selected = current as string[];
      return RECYCLER_APPLICATION_DECLARATIONS.every(statement => selected.includes(statement));
    }
    return Array.isArray(current) ? current.length > 0 : typeof current === 'string' && current.trim().length > 0;
  }).length;

  return {
    completed,
    required: uniqueRequired.length,
    percent: uniqueRequired.length ? Math.round((completed / uniqueRequired.length) * 100) : 0,
    ready: completed === uniqueRequired.length,
  };
}

export function maskRecyclerApplicationSensitiveValues(value: unknown): RecyclerOnboardingApplication {
  const application = sanitizeRecyclerOnboardingApplication(value);
  for (const name of ['accountNumber', 'entityPan']) {
    const current = application[name];
    if (typeof current === 'string' && current) {
      const normalized = current.replace(/\s/g, '');
      application[name] = normalized.length > 4 ? `•••• ${normalized.slice(-4)}` : 'Provided (masked)';
    }
  }
  return application;
}
