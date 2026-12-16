export type Org = {
  id: string;
  name: string;
  kind: 'district' | 'school' | 'class';
  parent_id: string | null;
  parent_name: string | null;
};
export type Person = {
  id: string;
  role: string;
  active: boolean;
  organization_id: string;
  organization_name: string;
  display_name: string;
  grade: number | null;
  term: string | null;
  school_id: string;
  school_name: string;
  confirmed: boolean;
  revision: number;
  self: boolean;
  central_recovery: boolean;
  email: string;
  enrollment_id: string | null;
};
export type GuardianLink = {
  guardian_membership_id: string;
  student_membership_id: string;
  authorized: boolean;
  guardian: string;
  student: string;
  organization_name: string;
  school_name: string;
};
export type Metric = {
  users: number;
  active: number;
  students: number;
  teachers: number;
  classes: number;
  schools: number;
};
export type RequestRow = {
  id: string;
  expired: boolean;
  payload: { role: string; name: string; district?: string };
  target: string | null;
  created_at: string;
};
type Snapshot = { name: string; grade: number | null; term: string | null; class: string };
export type Audit = {
  id: string;
  action: string;
  created_at: string;
  subject: string;
  actor: string;
  reason?: string;
  previous_values?: Snapshot;
  new_values?: Snapshot;
};
export type RosterRow = {
  user_id: string;
  organization_id: string;
  role: string;
  display_name: string;
  grade: string;
  term: string;
};
export type AdminState = {
  error?: string;
  preview?: (RosterRow & { organization: string })[];
  requestId?: string;
};
export type SelectOption = { id: string; label: string };
export type PickKind = 'district' | 'school' | 'class' | 'student' | 'teacher' | 'parent' | 'member';
export type Filters = {
  q?: string;
  offset?: number;
  role?: string;
  school?: string;
  class?: string;
  grade?: number;
  active?: boolean;
};
export function adminUrl(membership: string, view = 'overview', extra: Record<string, string> = {}) {
  return '/admin?' + new URLSearchParams({ membership, view, ...extra });
}
export const roleNames: Record<string, string> = {
  district_admin: 'District administrator',
  school_admin: 'School administrator',
  teacher: 'Teacher',
  parent: 'Parent or guardian',
  student: 'Student',
};
export const pageSize = 25;
export function orgLabel(org: Org) {
  return [org.name, org.parent_name].filter(Boolean).join(' · ');
}
export const titles = {
  overview: 'Overview',
  schools: 'Schools',
  classes: 'Classrooms',
  users: 'Users',
  students: 'Student enrollments',
  guardians: 'Guardian access',
  imports: 'Roster imports',
  audit: 'Audit activity',
  requests: 'Account requests',
  create: 'Create user',
  detail: 'User details',
};
