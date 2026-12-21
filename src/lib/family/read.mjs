// Uses only caller-scoped RPCs. Never pass a privileged client to this adapter.
export async function readSchool(client, membership) {
  try {
    const [children, assignments] = await Promise.all([
      client.rpc('parent_child_summary', { p_membership: membership.id }),
      client.rpc('learning_assignment_list', {
        p_membership: membership.id, p_student: null, p_offset: 0, p_pending: false,
      }),
    ]);
    if (children.error || assignments.error || !Array.isArray(children.data) || !Array.isArray(assignments.data)) {
      return { ok: false, children: [], assignments: [] };
    }
    return { ok: true, children: children.data, assignments: assignments.data };
  } catch {
    return { ok: false, children: [], assignments: [] };
  }
}

export function parentMemberships(memberships) {
  return memberships.filter(m => m.role === 'parent').sort((a, b) =>
    a.organization.localeCompare(b.organization) || a.id.localeCompare(b.id));
}

export const schoolPageSize = 8;
export function schoolPage(parents, rawOffset) {
  const value = typeof rawOffset === 'string' && /^\d{1,6}$/.test(rawOffset) ? Number(rawOffset) : 0;
  const last = Math.max(0, Math.floor((parents.length - 1) / schoolPageSize) * schoolPageSize);
  const offset = Math.min(last, Math.floor(value / schoolPageSize) * schoolPageSize);
  return { offset, schools: parents.slice(offset, offset + schoolPageSize), more: offset + schoolPageSize < parents.length };
}
