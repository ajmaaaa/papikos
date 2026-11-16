export function navigateNotification(link, role, navigate) {
  const targets = {
    tenant: {
      'tenant-bookings': ['tenant-dashboard', 'bookings'],
      'tenant-payments': ['tenant-dashboard', 'payments'],
    },
    owner: {
      'owner-bookings': ['owner-dashboard', 'bookings'],
      'owner-tenants': ['owner-dashboard', 'tenants'],
      // Existing payment notifications and older booking notifications share tenant links.
      'tenant-bookings': ['owner-dashboard', 'bookings'],
      'tenant-payments': ['owner-dashboard', 'transactions'],
    },
    admin: {
      'admin-verification': ['admin-dashboard', 'verification'],
    },
  };
  const target = targets[role]?.[link];
  if (!Array.isArray(target)) return false;
  navigate(target[0], { tab: target[1] });
  return true;
}
