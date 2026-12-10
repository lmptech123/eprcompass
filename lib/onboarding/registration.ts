import { isBusinessActivity } from './clientSetup';
export const PURPOSES = [
  { value:'company', label:'Manage my company compliance' },
  { value:'agency', label:'Manage compliance for clients' },
  { value:'recycler', label:'Offer recycling services' },
  { value:'referral', label:'Refer businesses' },
  { value:'learner', label:'Learn or get certified' },
] as const;
export const WORKSPACE_TYPES = [
  { value:'pibo', label:'PIBO workspace' },
  { value:'pwp', label:'PWP workspace' },
] as const;
export type WorkspaceType = typeof WORKSPACE_TYPES[number]['value'];

export function workspacePurposeForType(value: unknown): 'company' | 'recycler' {
  if (value === 'pibo') return 'company';
  if (value === 'pwp') return 'recycler';
  throw new Error('Choose a PIBO or PWP workspace');
}

export function workspaceTypeForPurpose(value: unknown): WorkspaceType | null {
  if (value === 'company') return 'pibo';
  if (value === 'recycler') return 'pwp';
  return null;
}

export function workspaceTypeLabel(value: unknown): string | null {
  if (value === 'pibo') return 'PIBO workspace';
  if (value === 'pwp') return 'PWP workspace';
  return null;
}

export function parseRegistration(value: unknown) {
  if (!value || typeof value !== 'object') throw new Error('Enter your registration details');
  const b=value as Record<string,unknown>;
  if (!PURPOSES.some(p=>p.value===b.purpose)) throw new Error('Select your purpose');
  const text=(key:string,max:number,required=true)=> {
    if (typeof b[key]!=='string' || (required && !b[key].trim()) || b[key].length>max) throw new Error(`Enter a valid ${key.replaceAll('_',' ')}`);
    return b[key].trim();
  };
  if (b.purpose==='company' && !isBusinessActivity(b.business_activity)) throw new Error('Select Importer, Manufacturer, or Both');
  return { full_name:text('full_name',160),purpose:b.purpose as string,company_name:text('company_name',160,b.purpose!=='learner'),country:text('country',100),business_activity:b.purpose==='company' ? b.business_activity as string : null };
}

export function parseWorkspaceRegistration(value: unknown) {
  if (!value || typeof value !== 'object') throw new Error('Enter your registration details');
  const body = value as Record<string, unknown>;
  const purpose = workspacePurposeForType(body.workspace_type);
  return parseRegistration({ ...body, purpose });
}
