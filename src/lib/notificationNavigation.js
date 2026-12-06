export function navigateNotification(link, role, navigate) {
  const targets = {
    tenant: {
      'tenant-bookings': ['tenant-dashboard', 'bookings'],
      'tenant-payments': ['tenant-dashboard', 'payments'],
      'tenant-disputes': ['tenant-dashboard', 'disputes'],
    },
    owner: {
      'owner-bookings': ['owner-dashboard', 'bookings'],
      'owner-tenants': ['owner-dashboard', 'tenants'],
      'owner-transactions': ['owner-dashboard', 'transactions'],
      'owner-my-kos': ['owner-dashboard', 'my-kos'],
      // Payment, booking, and complaint notifications reuse tenant links.
      'tenant-bookings': ['owner-dashboard', 'bookings'],
      'tenant-payments': ['owner-dashboard', 'transactions'],
      'tenant-disputes': ['owner-dashboard', 'tenants'],
    },
    admin: {
      'admin-verification': ['admin-dashboard', 'verification'],
      'admin-listing-appeals': ['admin-dashboard', 'listing-appeals'],
      'admin-disputes': ['admin-dashboard', 'disputes'],
      'tenant-disputes': ['admin-dashboard', 'disputes'],
    },
  };
  const target = targets[role]?.[link];
  if (!Array.isArray(target)) return false;
  navigate(target[0], { tab: target[1] });
  return true;
}
