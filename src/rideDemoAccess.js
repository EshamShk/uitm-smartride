export function getRideDemoRole(enabled, approvedUserId, membership) {
  if (!enabled || !approvedUserId || membership?.owner !== approvedUserId) return null;
  return membership.role === 'rider' || membership.role === 'driver' ? membership.role : null;
}

export function isRideDemoTab(tab) {
  return tab === 'demo' || tab === 'advance';
}
