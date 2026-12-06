import { uuid } from '../lib/domain';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { TANJUNGPINANG_LANDMARKS } from '../data/landmarks';

const AppContext = createContext();
const empty = { currentUser: null, savedKosIds: [], users: [], kostList: [], listingAppeals: [], bookings: [], transactions: [], invoices: [], reviews: [], disputes: [], notifications: [], payouts: [], refundCases: [], settings: {} };
function setCsrf(token) { if (token) document.querySelector('meta[name="csrf-token"]')?.setAttribute('content', token); }
export async function api(path, data, method = 'GET') {
  const isForm = data instanceof FormData;
  const headers = { Accept: 'application/json', 'X-Requested-With': 'XMLHttpRequest' };
  if (method !== 'GET') headers['X-CSRF-TOKEN'] = document.querySelector('meta[name="csrf-token"]')?.content || '';
  if (data && !isForm) headers['Content-Type'] = 'application/json';
  const response = await fetch(path, { method, headers, credentials: 'same-origin', body: data ? (isForm ? data : JSON.stringify(data)) : undefined });
  const payload = await response.json().catch(() => ({ message: 'Server belum memberi respons yang dapat diproses.' }));
  setCsrf(payload.csrfToken);
  if (!response.ok) {
    const error = new Error(Object.values(payload.errors || {}).flat()[0] || payload.message || 'Permintaan tidak dapat diproses.');
    error.status = response.status; error.payload = payload; throw error;
  }
  return payload;
}
const pagePaths = { home: '/', search: '/cari', 'tenant-dashboard': '/penyewa', 'owner-dashboard': '/pemilik', 'admin-dashboard': '/admin' };
function readPage() { const p = location.pathname; return p.startsWith('/kos/') ? 'detail' : Object.keys(pagePaths).find(k => pagePaths[k] === p) || 'home'; }

export function AppProvider({ children }) {
  const [state, setState] = useState(empty);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [busy, setBusy] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [currentPage, setCurrentPage] = useState(readPage);
  const [selectedKosId, setSelectedKosId] = useState(location.pathname.startsWith('/kos/') ? location.pathname.split('/')[2] : null);
  const [ownerTab, setOwnerTab] = useState('summary');
  const [tenantTab, setTenantTab] = useState('bookings');
  const [adminTab, setAdminTab] = useState('stats');
  const [shouldOpenFilter, setShouldOpenFilter] = useState(false);
  const [selectedLandmark, setSelectedLandmark] = useState(TANJUNGPINANG_LANDMARKS[0]);
  const [searchParams, setSearchParams] = useState({ keyword: '', district: 'Semua Kecamatan', type: 'Semua', minPrice: '', maxPrice: '', facilities: [], sortBy: 'rating', onlyAvailable: false, maxDistanceKm: '' });
  const [activeModal, setActiveModal] = useState(null);
  const [modalData, setModalData] = useState(null);
  const toastTimers = useRef(new Set());
  const pendingFavorite = useRef(null);
  const bookingKeys = useRef(new Map());
  const showToast = useCallback((title, message, type = 'success') => {
    const id = uuid(); setToasts(prev => [...prev, { id, title, message, type }]);
    const timer = setTimeout(() => { setToasts(prev => prev.filter(t => t.id !== id)); toastTimers.current.delete(timer); }, 6500);
    toastTimers.current.add(timer);
  }, []);
  const removeToast = id => setToasts(prev => prev.filter(t => t.id !== id));
  const openModal = (name, data = null) => { setModalData(data); setActiveModal(name); };
  const closeModal = () => { setActiveModal(null); setModalData(null); };
  const refresh = useCallback(async () => {
    const data = await api('/api/bootstrap'); setState(data); setLoadError(''); return data;
  }, []);
  useEffect(() => {
    const url = new URL(location.href);
    const google = url.searchParams.get('google');
    if (google) {
      url.searchParams.delete('google');
      history.replaceState({}, '', url);
    }
    const applyStoredFavorite = async () => {
      const favorite = sessionStorage.getItem('papikos.google.favorite');
      sessionStorage.removeItem('papikos.google.favorite');
      if (favorite && /^\d+$/.test(favorite)) {
        await api(`/api/saved-kos/${favorite}`, {}, 'PUT');
        await refresh();
      }
    };
    refresh().then(async data => {
      if (google === 'signup') {
        if (data.currentUser) await applyStoredFavorite();
        else if (!data.googleSignup) {
          sessionStorage.removeItem('papikos.google.favorite');
          showToast('Google', 'Sesi pendaftaran Google telah berakhir. Silakan mulai lagi.', 'danger');
        }
      } else if (google === 'login' && data.currentUser) {
        await applyStoredFavorite();
      } else if (google) {
        sessionStorage.removeItem('papikos.google.favorite');
        const message = google === 'linked' ? 'Akun Google sudah tertaut.' : google === 'link_required'
          ? 'Masuk dengan kata sandi dulu, lalu tautkan Google di Pengaturan Akun.' : google === 'link_failed'
          ? 'Akun Google tidak dapat ditautkan. Gunakan email yang sama dengan akun PAPIKOS Anda.' : 'Login Google tidak selesai. Silakan coba kembali.';
        showToast('Google', message, google === 'linked' ? 'success' : 'danger');
        if (!data.currentUser) openModal('login');
      }
      if (data.googleSignup && !data.currentUser && (!google || google === 'signup')) openModal('googleSignup');
    }).catch(e => { if (google) showToast('PAPIKOS', e.message, 'danger'); else setLoadError(e.message); }).finally(() => setLoading(false));
    const timer = setInterval(() => { if (!document.hidden) refresh().catch(() => {}); }, 20000);
    const onPop = () => { setCurrentPage(readPage()); if (location.pathname.startsWith('/kos/')) setSelectedKosId(location.pathname.split('/')[2]); };
    addEventListener('popstate', onPop);
    if (location.pathname.startsWith('/reset-password/')) openModal('resetPassword', { token: location.pathname.split('/')[2], email: new URLSearchParams(location.search).get('email') || '' });
    return () => { clearInterval(timer); removeEventListener('popstate', onPop); for (const t of toastTimers.current) clearTimeout(t); };
  }, [refresh, showToast]);
  const navigate = (page, params = {}) => {
    const expected = { 'tenant-dashboard': 'tenant', 'owner-dashboard': 'owner', 'admin-dashboard': 'admin' }[page];
    if (expected && !state.currentUser) { openModal('login'); return; }
    if (expected && state.currentUser?.role !== expected) { showToast('Akses dibatasi', 'Halaman ini tidak tersedia untuk peran akun Anda.', 'danger'); return; }
    setCurrentPage(page); if (params.kosId) setSelectedKosId(String(params.kosId));
    if (params.tab && page === 'owner-dashboard') setOwnerTab(params.tab);
    if (params.tab && page === 'tenant-dashboard') setTenantTab(params.tab);
    if (params.tab && page === 'admin-dashboard') setAdminTab(params.tab);
    if (params.openFilter) setShouldOpenFilter(true);
    const url = page === 'detail' ? `/kos/${params.kosId || selectedKosId}` : pagePaths[page] || '/';
    if (location.pathname !== url) history.pushState({}, '', url);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const mutate = async (path, data, method = 'POST', close = false) => {
    setBusy(v => v + 1);
    try {
      const result = await api(path, data, method); await refresh();
      if (result.message) showToast('PAPIKOS', result.message);
      if (close) closeModal(); return result;
    } catch (error) {
      if (error.status === 401) { setState(empty); openModal('login'); }
      showToast('Permintaan belum selesai', error.message, 'danger'); return false;
    } finally { setBusy(v => v - 1); }
  };
  const completeLogin = async ({ role }) => {
    closeModal();
    if (pendingFavorite.current) {
      const id = pendingFavorite.current; pendingFavorite.current = null;
      await mutate(`/api/saved-kos/${id}`, {}, 'PUT');
    }
    const page = role === 'pemilik' ? 'owner-dashboard' : role === 'admin' ? 'admin-dashboard' : 'tenant-dashboard';
    setCurrentPage(page); history.pushState({}, '', pagePaths[page]);
  };
  const login = async (identifier, password) => {
    const result = await mutate('/api/auth/login', { identifier, password });
    if (result?.otpRequired) openModal('otp', result);
    else if (result) await completeLogin(result);
    return Boolean(result);
  };
  const completeGoogleSignup = async role => {
    const result = await mutate('/api/auth/google/complete', { role });
    if (!result) return false;
    const favorite = sessionStorage.getItem('papikos.google.favorite') || pendingFavorite.current;
    pendingFavorite.current = null;
    sessionStorage.removeItem('papikos.google.favorite');
    if (favorite && /^\d+$/.test(String(favorite))) await mutate(`/api/saved-kos/${favorite}`, {}, 'PUT');
    await completeLogin({ role: result.role });
    return true;
  };
  const startGoogle = async (link = false) => {
    const result = await mutate(link ? '/api/profile/google' : '/api/auth/google', {});
    if (!result) return;
    if (!link) {
      if (pendingFavorite.current) sessionStorage.setItem('papikos.google.favorite', pendingFavorite.current);
      else sessionStorage.removeItem('papikos.google.favorite');
    }
    window.location.assign(result.url);
  };
  const register = async data => {
    setBusy(v => v + 1);
    try { const result = await api('/api/auth/register', data, 'POST'); showToast('Akun dibuat', result.message); openModal('login'); return result; }
    catch (e) { showToast('Registrasi belum selesai', e.message, 'danger'); return { error: e.message, ...e.payload }; }
    finally { setBusy(v => v - 1); }
  };
  const verifyOtp = async code => {
    const result = await mutate('/api/auth/otp', { code });
    if (result) await completeLogin(result);
  };
  const resendOtp = async () => {
    const result = await mutate('/api/auth/otp/resend', {});
    if (result) setModalData(result);
  };
  const logout = async () => { if (await mutate('/api/auth/logout', {})) { closeModal(); setCurrentPage('home'); history.pushState({}, '', '/'); } };
  const updateProfile = async data => {
    const booking = activeModal === 'profile' ? modalData?.booking : null;
    const result = await mutate('/api/profile', data, 'PATCH');
    if (result?.challenges?.length) openModal('verifyContact', { challenges: result.challenges, booking });
    else if (result && booking) openModal('booking', booking);
    else if (result) closeModal();
    return result;
  };
  const toggleSavedKos = id => { if (!state.currentUser) { pendingFavorite.current = id; openModal('login'); return; } return mutate(`/api/saved-kos/${id}`, {}, state.savedKosIds.includes(String(id)) ? 'DELETE' : 'PUT'); };
  const changePassword = async data => { const result = await mutate('/api/profile/password', data); if (result) { setCurrentPage('home'); history.pushState({}, '', '/'); openModal('login'); } return result; };
  const toggleUserStatus = id => { const reason = prompt('Alasan perubahan status akun:'); return reason?.trim() ? mutate(`/api/users/${id}/status`, { reason }) : false; };
  const addOrUpdateKos = data => mutate(data.id ? `/api/kos/${data.id}` : '/api/kos', { ...data, roomTypes: data.roomTypes.map(rt => ({ ...rt, id: /^\d+$/.test(rt.id || '') ? Number(rt.id) : null })) }, data.id ? 'PUT' : 'POST', true);
  const deleteKos = id => confirm('Arsipkan kos ini? Riwayat transaksi akan tetap tersimpan.') ? mutate(`/api/kos/${id}/status`, { action: 'archive' }) : false;
  const toggleKosVisibility = id => mutate(`/api/kos/${id}/status`, { action: 'visibility' });
  const verifyKos = (id, status, note = '') => mutate(`/api/kos/${id}/verification`, { status, note, version: state.kostList.find(k => k.id === String(id))?.version });
  const createBooking = async data => { const fingerprint = JSON.stringify([data.roomTypeId, data.startDate, data.notes || '']); if (!bookingKeys.current.has(fingerprint)) bookingKeys.current.set(fingerprint, uuid()); const result = await mutate('/api/bookings', { ...data, requestKey: bookingKeys.current.get(fingerprint) }, 'POST', true); if (result) { bookingKeys.current.delete(fingerprint); navigate('tenant-dashboard'); } return result; };
  const respondBooking = (id, action, reason = '') => mutate(`/api/bookings/${id}/decision`, { action, reason, version: state.bookings.find(b => b.id === String(id))?.version });
  const previewCancellation = id => api(`/api/bookings/${id}/cancel-preview`);
  const cancelBooking = async id => {
    setBusy(v => v + 1);
    try {
      const quote = await previewCancellation(id);
      const booking = state.bookings.find(b => b.id === String(id));
      if (!booking) throw new Error('Pemesanan tidak ditemukan. Muat ulang halaman.');
      openModal('cancelBooking', { booking, quote }); return true;
    } catch (error) { showToast('Pembatalan belum tersedia', error.message, 'danger'); return false; }
    finally { setBusy(v => v - 1); }
  };
  const confirmCancellation = (id, quoteToken) => mutate(`/api/bookings/${id}/cancel`, { quoteToken }, 'POST', true);
  const processPayment = (invoiceId, requestKey) => mutate(`/api/invoices/${invoiceId}/checkout`, { requestKey });
  const checkPaymentStatus = invoiceId => mutate(`/api/invoices/${invoiceId}/status`, {});
  const requestMoveOut = (id, date, reason, requestException = false) => mutate(`/api/bookings/${id}/exit`, { date, reason, requestException }, 'POST', true);
  const withdrawMoveOut = (id, exitId) => mutate(`/api/bookings/${id}/exit-withdraw`, { exitId });
  const decideMoveOut = (id, data) => mutate(`/api/bookings/${id}/exit-decision`, data);
  const confirmPhysicalExit = (id, data) => mutate(`/api/bookings/${id}/exit-physical`, data);
  const decideDeposit = (id, data) => mutate(`/api/bookings/${id}/deposit`, data);
  const recordDepositTransfer = (id, data) => mutate(`/api/bookings/${id}/deposit-transfer`, data);
  const sendLateWarning = id => mutate(`/api/bookings/${id}/warning`, {});
  const terminateLease = id => { openModal('terminateLease', { booking: state.bookings.find(b => b.id === String(id)) }); };
  const addReview = data => mutate('/api/reviews', data, 'POST', true);
  const moderateReview = (id, visible, reason, version) => mutate(`/api/reviews/${id}/moderation`, { visible, reason, version });
  const submitDispute = data => {
    const bookingId = data.bookingId || modalData?.bookingId || state.bookings.find(b => b.bookingCode === data.transactionId || b.id === data.transactionId)?.id || state.transactions.find(t => t.id === data.transactionId)?.bookingId;
    const form = new FormData(); form.append('bookingId', bookingId || ''); form.append('description', `${data.category}: ${data.description}`);
    for (const file of data.files || []) form.append('files[]', file);
    return mutate('/api/complaints', form, 'POST', true);
  };
  const resolveDispute = (id, status, note) => mutate(`/api/complaints/${id}/decision`, { status, note, version: state.disputes.find(d => d.id === String(id))?.version });
  const replyToDispute = (id, note) => mutate(`/api/complaints/${id}/reply`, { note });
  const markNotificationAsRead = id => mutate(`/api/notifications/${id}/read`, {});
  const markAllNotificationsAsRead = () => mutate('/api/notifications/read', {});
  return <AppContext.Provider value={{ ...state, loading, loadError, busy: busy > 0, refresh, mutate, role: state.currentUser?.role || 'guest', login, startGoogle, completeGoogleSignup, register, verifyOtp, resendOtp, logout, updateProfile, toggleSavedKos, changePassword, toggleUserStatus, addOrUpdateKos, deleteKos, toggleKosVisibility, verifyKos, createBooking, respondBooking, cancelBooking, previewCancellation, confirmCancellation, processPayment, checkPaymentStatus, requestMoveOut, withdrawMoveOut, decideMoveOut, confirmPhysicalExit, decideDeposit, recordDepositTransfer, sendLateWarning, terminateLease, addReview, moderateReview, submitDispute, resolveDispute, replyToDispute, markNotificationAsRead, markAllNotificationsAsRead, toasts, showToast, removeToast, selectedLandmark, setSelectedLandmark, searchParams, setSearchParams, currentPage, navigate, ownerTab, setOwnerTab, tenantTab, setTenantTab, adminTab, setAdminTab, shouldOpenFilter, setShouldOpenFilter, selectedKosId, setSelectedKosId, activeModal, modalData, openModal, closeModal }}>{children}</AppContext.Provider>;
}
export function useApp() { const app = useContext(AppContext); if (!app) throw new Error('useApp requires AppProvider'); return app; }
