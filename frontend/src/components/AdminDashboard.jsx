import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarPlus,
  Check,
  Clock,
  MessageSquare,
  Plus,
  RotateCcw,
  Users,
} from 'lucide-react';
import { DOCTORS, getLocalDateStr } from '../data/seedData';
import {
  detectConflict,
  formatIndonesianDate,
  getStatusLabel,
  timeToMinutes,
} from '../utils/scheduleUtils';

export function AdminDashboard({
  appointments,
  onNavigate,
  onOpenAdminModal,
  onSelectAppointment,
  onApproveProposal,
  onRequestRevision,
  onOpenDraftWA,
}) {
  const today = getLocalDateStr(0);
  const todayLabel = formatIndonesianDate(today);

  const todayAll = appointments.filter((a) => a.date === today);
  const todayConfirmed = todayAll.filter((a) => a.status === 'confirmed');
  const todayCancelled = todayAll.filter((a) => a.status === 'cancelled');
  const pendingProposals = appointments
    .filter((a) => a.status === 'pending')
    .sort((a, b) => a.date.localeCompare(b.date) || timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div className="eyebrow">
            <Users size={13} />
            <span>PORTAL ADMIN FRONT OFFICE • {todayLabel.toUpperCase()}</span>
          </div>
          <h1 className="page-heading">Dashboard Operasional Klinik</h1>
          <p className="page-subheading">
            Ringkasan jadwal hari ini untuk 5 dokter praktik, antrean persetujuan pengajuan, dan pemeriksaan slot.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => onOpenAdminModal(null)}>
          <CalendarPlus size={16} />
          <span>+ Tambah Janji Pasien</span>
        </button>
      </div>

      {/* KPI Ringkasan Hari Ini */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Janji Hari Ini</div>
          <div className="kpi-value">{todayAll.length}</div>
          <div className="kpi-note">Seluruh 5 dokter praktik</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Terkonfirmasi Hari Ini</div>
          <div className="kpi-value" style={{ color: 'var(--success-text)' }}>
            {todayConfirmed.length}
          </div>
          <div className="kpi-note">Masuk jadwal resmi bilik</div>
        </div>
        <div className="kpi-card" style={{ borderColor: pendingProposals.length > 0 ? 'var(--brand-yellow)' : undefined }}>
          <div className="kpi-label">Menunggu Persetujuan</div>
          <div className="kpi-value" style={{ color: 'var(--warning-text)' }}>
            {pendingProposals.length}
          </div>
          <div className="kpi-note">Pengajuan masuk dari dokter</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Dibatalkan Hari Ini</div>
          <div className="kpi-value" style={{ color: 'var(--danger-text)' }}>
            {todayCancelled.length}
          </div>
          <div className="kpi-note">Slot otomatis dibuka kembali</div>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Kolom Kiri: Jadwal Seluruh 5 Dokter Hari Ini */}
        <div>
          <div className="section-header">
            <div>
              <div className="eyebrow" style={{ color: 'var(--text-muted)' }}>
                SINKRONISASI 5 DOKTER
              </div>
              <h2 className="section-title">Jadwal Seluruh Dokter Hari Ini</h2>
            </div>
            <button type="button" className="link-action" onClick={() => onNavigate('schedule')}>
              <span>Buka Kalender Lengkap</span>
              <ArrowRight size={14} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {DOCTORS.map((doc) => {
              const docToday = todayAll
                .filter((a) => a.doctorId === doc.id && a.status !== 'needs_revision')
                .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

              return (
                <div key={doc.id} className="card" style={{ padding: 16 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 10,
                      marginBottom: docToday.length > 0 ? 12 : 6,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div className="avatar-circle light">{doc.initials}</div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: 15 }}>{doc.name}</strong>
                          {doc.isByCall && <span className="badge badge-bycall">By Call</span>}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {doc.specialization} • {doc.roomShort} • {doc.practiceHours}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      onClick={() => onOpenAdminModal({ doctorId: doc.id, date: today })}
                    >
                      <Plus size={14} />
                      <span>Tambah Janji</span>
                    </button>
                  </div>

                  {docToday.length > 0 ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {docToday.map((appt) => {
                        const badgeCls =
                          appt.status === 'confirmed'
                            ? 'badge-confirmed'
                            : appt.status === 'pending'
                            ? 'badge-pending'
                            : 'badge-cancelled';
                        return (
                          <div
                            key={appt.id}
                            onClick={() => onSelectAppointment(appt)}
                            style={{
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              gap: 10,
                              padding: '9px 12px',
                              borderRadius: 10,
                              background: 'var(--bg-canvas)',
                              border: '1px solid var(--border-light)',
                              cursor: 'pointer',
                              flexWrap: 'wrap',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                              <strong style={{ fontSize: 13, color: 'var(--sage-primary)', minWidth: 92 }}>
                                {appt.startTime} - {appt.endTime}
                              </strong>
                              <div>
                                <div
                                  style={{
                                    fontSize: 13,
                                    fontWeight: 700,
                                    textDecoration: appt.status === 'cancelled' ? 'line-through' : 'none',
                                  }}
                                >
                                  {appt.patientName}
                                </div>
                                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                                  {appt.purpose}
                                </div>
                              </div>
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                              <span className={`badge ${badgeCls}`}>• {getStatusLabel(appt.status)}</span>
                              {appt.status === 'confirmed' && (
                                <button
                                  type="button"
                                  className="btn btn-secondary btn-sm"
                                  title="Buat Draf Pesan Konfirmasi WA"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenDraftWA(appt);
                                  }}
                                >
                                  <MessageSquare size={13} />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', paddingTop: 4 }}>
                      {doc.isByCall
                        ? 'Belum ada panggilan / janji terjadwal untuk hari ini.'
                        : 'Seluruh slot praktik reguler hari ini masih kosong.'}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Kolom Kanan: Antrean Pengajuan Menunggu Persetujuan */}
        <div>
          <div className="section-header">
            <div>
              <div className="eyebrow" style={{ color: 'var(--text-muted)' }}>
                PERLU TINDAKAN FO
              </div>
              <h2 className="section-title">Pengajuan Menunggu</h2>
            </div>
            <button type="button" className="link-action" onClick={() => onNavigate('approvals')}>
              <span>Kelola Semua</span>
              <ArrowRight size={14} />
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {pendingProposals.map((item) => {
              const doc = DOCTORS.find((d) => d.id === item.doctorId);
              const conflict = detectConflict({
                appointments,
                doctorId: item.doctorId,
                date: item.date,
                startTime: item.startTime,
                endTime: item.endTime,
                excludeId: item.id,
              });

              return (
                <div key={item.id} className="card" style={{ padding: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span className="badge badge-pending">• Menunggu Persetujuan</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                      {formatIndonesianDate(item.date, { withDay: false, shortMonth: true })}
                    </span>
                  </div>

                  <div style={{ fontSize: 15, fontWeight: 800 }}>{item.patientName}</div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--sage-primary)', marginTop: 2 }}>
                    {doc?.name}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Clock size={13} />
                    <span>
                      {item.startTime} - {item.endTime} WIB • {item.purpose}
                    </span>
                  </div>

                  {conflict.hasConflict && (
                    <div className="alert-box danger" style={{ marginTop: 10, padding: '8px 10px', fontSize: 12 }}>
                      <AlertTriangle size={15} style={{ flexShrink: 0, marginTop: 1 }} />
                      <span>{conflict.reason}</span>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => onApproveProposal(item.id)}
                    >
                      <Check size={14} />
                      <span>Setujui</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-outline btn-sm"
                      style={{ flex: 1 }}
                      onClick={() => onRequestRevision(item)}
                    >
                      <RotateCcw size={14} />
                      <span>Minta Penyesuaian</span>
                    </button>
                  </div>
                </div>
              );
            })}

            {pendingProposals.length === 0 && (
              <div className="card" style={{ padding: 22, textAlign: 'center', fontSize: 13, color: 'var(--text-muted)' }}>
                Semua pengajuan dokter sudah ditinjau. Tidak ada antrean menunggu.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
