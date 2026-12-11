import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { scheduleService } from './services/scheduleService';
import { LoginPage } from './components/LoginPage';
import { AppLayout } from './components/AppLayout';
import { DoctorDashboard } from './components/DoctorDashboard';
import { DoctorProposalsPage } from './components/DoctorProposalsPage';
import { AdminDashboard } from './components/AdminDashboard';
import { AdminApprovalsPage } from './components/AdminApprovalsPage';
import { ClinicAnalyticsPage } from './components/ClinicAnalyticsPage';
import { ScheduleView } from './components/ScheduleView';
import {
  AdminAppointmentModal,
  AppointmentDetailModal,
  ProposalFormModal,
  ReasonPromptModal,
  WhatsAppDraftModal,
} from './components/Modals';

export default function App() {
  const [user, setUser] = useState(() => scheduleService.getSavedSession());
  const [activeTab, setActiveTab] = useState('dashboard');
  const [appointments, setAppointments] = useState([]);
  const [loadingData, setLoadingData] = useState(false);

  // Toast status (berhasil / gagal / proses)
  const [toasts, setToasts] = useState([]);

  // Modal states
  const [detailAppointment, setDetailAppointment] = useState(null);
  const [proposalModalState, setProposalModalState] = useState({ open: false, initialData: null });
  const [adminModalState, setAdminModalState] = useState({ open: false, initialData: null });
  const [reasonPromptState, setReasonPromptState] = useState({
    open: false,
    mode: null, // 'revision' | 'cancel'
    target: null,
  });
  const [draftState, setDraftState] = useState({
    appointment: null,
    data: null,
    useFallbackOnly: false,
  });

  const pushToast = useCallback((type, title, message) => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const refreshAppointments = useCallback(
    async (activeUser = user) => {
      if (!activeUser) return;
      setLoadingData(true);
      try {
        const data = await scheduleService.listAppointments(activeUser);
        setAppointments(data);
      } catch (err) {
        pushToast('error', 'Gagal Memuat Jadwal', err.message || 'Terjadi kesalahan saat mengambil data.');
      } finally {
        setLoadingData(false);
      }
    },
    [user, pushToast]
  );

  useEffect(() => {
    if (user) {
      refreshAppointments(user);
    }
  }, [user, refreshAppointments]);

  const handleLogin = async (credentials) => {
    const loggedInUser = await scheduleService.login(credentials);
    setUser(loggedInUser);
    setActiveTab('dashboard');
    pushToast('success', 'Berhasil Masuk', `Selamat datang, ${loggedInUser.name}`);
  };

  const handleLogout = () => {
    scheduleService.logout();
    setUser(null);
    setAppointments([]);
    setDetailAppointment(null);
    setProposalModalState({ open: false, initialData: null });
    setAdminModalState({ open: false, initialData: null });
    pushToast('info', 'Keluar Sistem', 'Anda telah keluar dari portal Dentalife.');
  };

  // Aksi Dokter: kirim atau perbaiki pengajuan
  const handleDoctorProposalSubmit = async (payload, editId) => {
    if (editId) {
      await scheduleService.updateDoctorProposal(editId, payload, user);
      pushToast('success', 'Pengajuan Diperbarui', 'Perubahan pengajuan telah dikirim ulang ke Admin FO.');
    } else {
      await scheduleService.submitDoctorProposal(payload, user);
      pushToast('success', 'Pengajuan Terkirim', 'Pengajuan janji masuk antrean persetujuan Admin FO.');
    }
    await refreshAppointments(user);
  };

  // Aksi Admin: tambah atau ubah janji
  const handleAdminAppointmentSubmit = async (payload, editId) => {
    if (editId) {
      await scheduleService.updateAppointmentByAdmin(editId, payload, user);
      pushToast('success', 'Janji Diperbarui', 'Perubahan jadwal langsung tersinkron ke dokter.');
    } else {
      await scheduleService.createByAdmin(payload, user);
      pushToast('success', 'Janji Tersimpan', 'Janji baru tersimpan dengan status Terkonfirmasi.');
    }
    await refreshAppointments(user);
  };

  // Aksi Admin: setujui pengajuan dokter
  const handleApproveProposal = async (id) => {
    try {
      await scheduleService.approveProposal(id, user);
      pushToast('success', 'Pengajuan Disetujui', 'Jadwal berubah menjadi Terkonfirmasi dan muncul di jadwal dokter.');
      await refreshAppointments(user);
    } catch (err) {
      pushToast('error', 'Persetujuan Ditolak (Bentrok)', err.message);
    }
  };

  // Aksi Admin: minta penyesuaian atau batalkan (wajib alasan)
  const handleConfirmReasonPrompt = async (reason) => {
    const { mode, target } = reasonPromptState;
    if (!target) return;

    if (mode === 'revision') {
      await scheduleService.requestRevision(target.id, reason, user);
      pushToast('warning', 'Dikembalikan untuk Penyesuaian', `Catatan dikirim ke dokter terkait pasien ${target.patientName}.`);
    } else if (mode === 'cancel') {
      await scheduleService.cancelAppointment(target.id, reason, user);
      pushToast('success', 'Janji Dibatalkan', `Slot ${target.startTime}–${target.endTime} kembali tersedia.`);
    }
    setDetailAppointment(null);
    await refreshAppointments(user);
  };

  const handleOpenDraftWA = async (appointment, useFallbackOnly = false) => {
    const data = await scheduleService.generateConfirmationDraft(appointment, { useFallbackOnly });
    setDraftState({
      appointment,
      data,
      useFallbackOnly,
    });
  };

  const handleQuickAdd = (slotPreset) => {
    if (user?.role === 'admin') {
      setAdminModalState({ open: true, initialData: slotPreset });
    } else {
      setProposalModalState({ open: true, initialData: slotPreset });
    }
  };

  if (!user) {
    return (
      <>
        <LoginPage onLogin={handleLogin} />
        <ToastContainer toasts={toasts} onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))} />
      </>
    );
  }

  const pendingBadgeCount =
    user.role === 'admin' ? appointments.filter((a) => a.status === 'pending').length : 0;
  const revisionBadgeCount =
    user.role === 'doctor'
      ? appointments.filter((a) => a.doctorId === user.id && a.status === 'needs_revision').length
      : 0;

  return (
    <>
      <AppLayout
        user={user}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onLogout={handleLogout}
        onPrimaryAction={() =>
          user.role === 'admin'
            ? setAdminModalState({ open: true, initialData: null })
            : setProposalModalState({ open: true, initialData: null })
        }
        pendingBadgeCount={pendingBadgeCount}
        revisionBadgeCount={revisionBadgeCount}
      >
        {loadingData && (
          <div className="alert-box info" style={{ marginBottom: 16 }}>
            <Info size={16} />
            <span>Memuat data jadwal praktik...</span>
          </div>
        )}

        {user.role === 'doctor' && activeTab === 'dashboard' && (
          <DoctorDashboard
            doctor={user}
            appointments={appointments}
            onNavigate={setActiveTab}
            onOpenProposalModal={(data) => setProposalModalState({ open: true, initialData: data })}
            onSelectAppointment={setDetailAppointment}
          />
        )}

        {user.role === 'doctor' && activeTab === 'schedule' && (
          <ScheduleView
            currentUser={user}
            appointments={appointments}
            onSelectAppointment={setDetailAppointment}
            onQuickAdd={handleQuickAdd}
          />
        )}

        {user.role === 'doctor' && activeTab === 'proposals' && (
          <DoctorProposalsPage
            doctor={user}
            appointments={appointments}
            onOpenProposalModal={(data) => setProposalModalState({ open: true, initialData: data })}
            onSelectAppointment={setDetailAppointment}
            onGoToSchedule={() => setActiveTab('schedule')}
          />
        )}

        {user.role === 'admin' && activeTab === 'dashboard' && (
          <AdminDashboard
            appointments={appointments}
            onNavigate={setActiveTab}
            onOpenAdminModal={(data) => setAdminModalState({ open: true, initialData: data })}
            onSelectAppointment={setDetailAppointment}
            onApproveProposal={handleApproveProposal}
            onRequestRevision={(target) =>
              setReasonPromptState({ open: true, mode: 'revision', target })
            }
            onOpenDraftWA={(appt) => handleOpenDraftWA(appt, false)}
          />
        )}

        {user.role === 'admin' && activeTab === 'schedule' && (
          <ScheduleView
            currentUser={user}
            appointments={appointments}
            onSelectAppointment={setDetailAppointment}
            onQuickAdd={handleQuickAdd}
          />
        )}

        {user.role === 'admin' && activeTab === 'approvals' && (
          <AdminApprovalsPage
            appointments={appointments}
            onApproveProposal={handleApproveProposal}
            onRequestRevision={(target) =>
              setReasonPromptState({ open: true, mode: 'revision', target })
            }
            onSelectAppointment={setDetailAppointment}
          />
        )}

        {user.role === 'admin' && activeTab === 'analytics' && (
          <ClinicAnalyticsPage appointments={appointments} />
        )}
      </AppLayout>

      {/* Modals */}
      <AppointmentDetailModal
        appointment={detailAppointment}
        currentUser={user}
        onClose={() => setDetailAppointment(null)}
        onEditByAdmin={(appt) => {
          setDetailAppointment(null);
          setAdminModalState({ open: true, initialData: appt });
        }}
        onCancelByAdmin={(appt) => {
          setReasonPromptState({ open: true, mode: 'cancel', target: appt });
        }}
        onOpenDraftWA={(appt) => handleOpenDraftWA(appt, false)}
        onFixProposal={(appt) => {
          setDetailAppointment(null);
          setProposalModalState({ open: true, initialData: appt });
        }}
      />

      {user.role === 'doctor' && (
        <ProposalFormModal
          isOpen={proposalModalState.open}
          doctor={user}
          appointments={appointments}
          initialData={proposalModalState.initialData}
          onClose={() => setProposalModalState({ open: false, initialData: null })}
          onSubmit={handleDoctorProposalSubmit}
        />
      )}

      {user.role === 'admin' && (
        <AdminAppointmentModal
          isOpen={adminModalState.open}
          appointments={appointments}
          initialData={adminModalState.initialData}
          onClose={() => setAdminModalState({ open: false, initialData: null })}
          onSubmit={handleAdminAppointmentSubmit}
          onParseWhatsApp={(text, opts) => scheduleService.parseWhatsAppMessage(text, opts)}
        />
      )}

      <ReasonPromptModal
        isOpen={reasonPromptState.open}
        title={
          reasonPromptState.mode === 'revision'
            ? `Minta Penyesuaian — ${reasonPromptState.target?.patientName || ''}`
            : `Batalkan Janji — ${reasonPromptState.target?.patientName || ''}`
        }
        subtitle={
          reasonPromptState.mode === 'revision'
            ? 'Alasan ini akan tampil langsung pada Portal Dokter agar dokter dapat memperbaiki pengajuan.'
            : 'Pembatalan akan mengosongkan kembali slot praktik dan menampilkan alasan kepada dokter.'
        }
        placeholder={
          reasonPromptState.mode === 'revision'
            ? 'Contoh: Jam 10.00 sudah terisi pasien lain. Mohon geser ke slot 15:30.'
            : 'Contoh: Pasien demam, reschedule ke pekan depan.'
        }
        confirmLabel={reasonPromptState.mode === 'revision' ? 'Kirim Catatan Penyesuaian' : 'Konfirmasi Batalkan Janji'}
        onClose={() => setReasonPromptState({ open: false, mode: null, target: null })}
        onConfirm={handleConfirmReasonPrompt}
      />

      <WhatsAppDraftModal
        appointment={draftState.appointment}
        draftData={draftState.data}
        onToggleFallback={() =>
          handleOpenDraftWA(draftState.appointment, !draftState.useFallbackOnly)
        }
        onClose={() => setDraftState({ appointment: null, data: null, useFallbackOnly: false })}
      />

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
    </>
  );
}

function ToastContainer({ toasts, onDismiss }) {
  if (toasts.length === 0) return null;
  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast ${t.type}`}>
          {t.type === 'error' ? (
            <AlertCircle size={18} color="#de7680" style={{ flexShrink: 0, marginTop: 1 }} />
          ) : t.type === 'warning' ? (
            <AlertCircle size={18} color="#ffcb2f" style={{ flexShrink: 0, marginTop: 1 }} />
          ) : (
            <CheckCircle2 size={18} color="#577256" style={{ flexShrink: 0, marginTop: 1 }} />
          )}
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 800, fontSize: 13 }}>{t.title}</div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>{t.message}</div>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#7d887d', padding: 2 }}
            aria-label="Tutup notifikasi"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
