export const appealStatusLabel = {
  pending: 'Menunggu tinjauan',
  approved: 'Disetujui',
  rejected: 'Ditolak',
};

const formatter = new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Jakarta' });
export const appealTime = value => formatter.format(new Date(value));
