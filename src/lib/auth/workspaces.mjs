export const labels = {
  platform_admin: 'Platform Administrator Workspace',
  district_admin: 'District Administrator Workspace',
  school_admin: 'School Administrator Workspace',
  instructional_admin: 'Instructional Administrator Workspace',
  platform_support: 'Platform Support Workspace',
  teacher: 'Teacher Workspace',
  parent: 'Parent and Family Workspace',
  student: 'Student Learning Adventure',
  content_author: 'Content Author Workspace',
  content_reviewer: 'Content Reviewer Workspace',
};
export const isAdmin = (role) => ['platform_admin', 'district_admin', 'school_admin'].includes(role);
export function dashboard(membership) {
  if (membership.role === 'parent') return '/family';
  const path = isAdmin(membership.role) ? '/admin' : membership.role === 'student' ? '/student' : '/adult';
  return path + '?membership=' + encodeURIComponent(membership.id);
}
export function destination(memberships, remembered) {
  if (memberships.length && memberships.every(m => m.role === 'parent')) return '/family';
  const target = memberships.length === 1 ? memberships[0] : memberships.find((m) => m.id === remembered);
  return target ? dashboard(target) : '/workspace';
}
export function workspaceName(m) {
  return [...new Set([m.organization, m.parent, m.tenants.name].filter(Boolean))].join(' · ');
}
