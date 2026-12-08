export type RegistryFilter = '' | 'wants' | 'approved' | 'pending' | 'declined' | 'unknown';
type RegistryGuest = { attendance: string; registryAttendance: boolean | null; registryApproved: boolean };

export function matchesRegistryFilter(row: RegistryGuest, filter: RegistryFilter) {
  if (!filter) return true;
  if (row.attendance !== 'yes') return false;
  switch (filter) {
    case 'wants': return row.registryAttendance === true;
    case 'approved': return row.registryApproved;
    case 'pending': return row.registryAttendance === true && !row.registryApproved;
    case 'declined': return row.registryAttendance === false;
    case 'unknown': return row.registryAttendance === null;
  }
}
