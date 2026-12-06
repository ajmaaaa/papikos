import React, { lazy, Suspense } from 'react';
import { AppProvider, useApp } from './context/AppContext';

// Layout & Common
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import MobileBottomNav from './components/layout/MobileBottomNav';
import ToastContainer from './components/common/ToastContainer';

// Modals
const LoginModal = lazy(() => import('./components/auth/LoginModal'));
const RegisterModal = lazy(() => import('./components/auth/RegisterModal'));
const OtpModal = lazy(() => import('./components/auth/OtpModal'));
const ProfileModal = lazy(() => import('./components/auth/ProfileModal'));
const ForgotPasswordModal = lazy(() => import('./components/auth/ForgotPasswordModal'));
const GoogleSignupModal = lazy(() => import('./components/auth/GoogleSignupModal'));
const BookingModal = lazy(() => import('./components/booking/BookingModal'));
const CancelBookingModal = lazy(() => import('./components/booking/CancelBookingModal'));
const MidtransModal = lazy(() => import('./components/booking/MidtransModal'));
const ReceiptModal = lazy(() => import('./components/booking/ReceiptModal'));
const KosFormModal = lazy(() => import('./components/owner/KosFormModal'));
const LeaseManagerModal = lazy(() => import('./components/owner/LeaseManagerModal'));
const AccountVerificationModals = lazy(() => import('./components/auth/AccountVerificationModals'));
const MoveOutModal = lazy(() => import('./components/tenant/MoveOutModal'));
const ReviewModal = lazy(() => import('./components/tenant/ReviewModal'));
const DisputeModal = lazy(() => import('./components/tenant/DisputeModal'));
const GalleryModal = lazy(() => import('./components/listing/GalleryModal'));

// Pages
import HomePage from './pages/HomePage';
const SearchPage = lazy(() => import('./pages/SearchPage'));
const DetailPage = lazy(() => import('./pages/DetailPage'));
const TenantDashboardPage = lazy(() => import('./pages/TenantDashboardPage'));
const OwnerDashboardPage = lazy(() => import('./pages/OwnerDashboardPage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));

function MainAppContent() {
  const app = useApp();
  const { currentPage, activeModal } = app;
  if (app.loading) return <div className="min-h-screen flex items-center justify-center bg-[#FAFAFA]"><p role="status" className="text-[#0F766E] font-semibold">Memuat PAPIKOS…</p></div>;
  if (app.loadError) return <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#FAFAFA] p-6"><h1 className="text-xl font-bold">PAPIKOS belum dapat dimuat</h1><p className="text-[#71717A]">{app.loadError}</p><button className="rounded-lg bg-[#0F766E] text-white px-5 py-3" onClick={() => app.refresh().catch(e => app.showToast('Belum tersambung', e.message, 'danger'))}>Coba lagi</button></div>;

  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAFA] text-[#18181B] font-sans antialiased">

      {/* 2. Header Sticky 72px */}
      <Navbar />

      {/* 3. Main Dynamic Content */}
      <main className="flex-1"><Suspense fallback={<p className="p-8 text-center" role="status">Memuat halaman…</p>}>
        {currentPage === 'home' && <HomePage />}
        {currentPage === 'search' && <SearchPage />}
        {currentPage === 'detail' && <DetailPage />}
        {currentPage === 'tenant-dashboard' && <TenantDashboardPage />}
        {currentPage === 'owner-dashboard' && <OwnerDashboardPage />}
        {currentPage === 'admin-dashboard' && <AdminDashboardPage />}
      </Suspense></main>

      {/* 4. Footer */}
      <Footer />

      {/* Mobile Bottom Navigation Bar */}
      <MobileBottomNav />

      {/* 5. Global Modals & Toasts */}
      <Suspense fallback={null}>
      {["login"].includes(activeModal) && <LoginModal key={'login-' + activeModal} />}
      {["register"].includes(activeModal) && <RegisterModal key={'register-' + activeModal} />}
      {["otp"].includes(activeModal) && <OtpModal key={'otp-' + activeModal} />}
      {["profile"].includes(activeModal) && <ProfileModal key={'profile-' + activeModal} />}
      {["forgotPassword"].includes(activeModal) && <ForgotPasswordModal key={'forgot-' + activeModal} />}
      {activeModal === 'googleSignup' && <GoogleSignupModal key="googleSignup" />}
      {["resetPassword", "verifyContact"].includes(activeModal) && <AccountVerificationModals key={'account-' + activeModal} />}
      {["booking"].includes(activeModal) && <BookingModal key={'booking-' + activeModal} />}
      {activeModal === 'cancelBooking' && <CancelBookingModal key={'cancel-' + app.modalData?.booking?.id} />}
      {["midtrans"].includes(activeModal) && <MidtransModal key={'payment-' + activeModal} />}
      {["receipt"].includes(activeModal) && <ReceiptModal key={'receipt-' + activeModal} />}
      {["kosForm"].includes(activeModal) && <KosFormModal key={'kos-' + activeModal} />}
      {["moveOut"].includes(activeModal) && <MoveOutModal key={'exit-' + activeModal} />}
      {["terminateLease", "moveOutRefund"].includes(activeModal) && <LeaseManagerModal key={'lease-' + activeModal} />}
      {["review"].includes(activeModal) && <ReviewModal key={'review-' + activeModal} />}
      {["dispute"].includes(activeModal) && <DisputeModal key={'dispute-' + activeModal} />}
      {["gallery"].includes(activeModal) && <GalleryModal />}
      </Suspense>
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainAppContent />
    </AppProvider>
  );
}
