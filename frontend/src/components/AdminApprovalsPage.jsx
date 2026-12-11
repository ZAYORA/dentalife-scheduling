import React, { useState } from 'react';
import { AlertTriangle, Check, Clock, Eye, RotateCcw } from 'lucide-react';
import { DOCTORS } from '../data/seedData';
import { detectConflict, formatIndonesianDate, getStatusLabel } from '../utils/scheduleUtils';

export function AdminApprovalsPage({
  appointments,
  onApproveProposal,
  onRequestRevision,
  onSelectAppointment,
}) {
  const [statusFilter, setStatusFilter] = useState('pending');
  const [doctorFilter, setDoctorFilter] = useState('all');

  const doctorProposals = appointments
    .filter((a) => a.createdByRole === 'doctor')
    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));

  const visible = doctorProposals.filter((a) => {
    const matchStatus = statusFilter === 'all' || a.status === statusFilter;
    const matchDoc = doctorFilter === 'all' || a.doctorId === doctorFilter;
    return matchStatus && matchDoc;
  });

  const countByStatus = {
    all: doctorProposals.length,
    pending: doctorProposals.filter((p) => p.status === 'pending').length,
    needs_revision: doctorProposals.filter((p) => p.status === 'needs_revision').length,
    confirmed: doctorProposals.filter((p) => p.status === 'confirmed').length,
  };

  return (
    <div>
      <div className="eyebrow">PORTAL ADMIN FO • PERSETUJUAN PENGAJUAN</div>
      <h1 className="page-heading">Pengajuan Janji dari Dokter</h1>
      <p className="page-subheading">
        Setujui pengajuan jadwal dokter agar menjadi terkonfirmasi, atau kembalikan beserta alasan penyesuaian.
      </p>

      <div className="toolbar-card">
        <div className="toolbar-row">
          <div className="filter-chips">
            <button
              type="button"
              className={`filter-chip ${statusFilter === 'pending' ? 'active' : ''}`}
              onClick={() => setStatusFilter('pending')}
            >
              Menunggu Persetujuan ({countByStatus.pending})
            </button>
            <button
              type="button"
              className={`filter-chip ${statusFilter === 'needs_revision' ? 'active' : ''}`}
              onClick={() => setStatusFilter('needs_revision')}
            >
              Perlu Penyesuaian ({countByStatus.needs_revision})
            </button>
            <button
              type="button"
              className={`filter-chip ${statusFilter === 'confirmed' ? 'active' : ''}`}
              onClick={() => setStatusFilter('confirmed')}
            >
              Sudah Disetujui ({countByStatus.confirmed})
            </button>
            <button
              type="button"
              className={`filter-chip ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              Semua ({countByStatus.all})
            </button>
          </div>

          <select
            className="form-control"
            style={{ width: 'auto', minWidth: 230, padding: '8px 12px', fontSize: 13 }}
            value={doctorFilter}
            onChange={(e) => setDoctorFilter(e.target.value)}
            aria-label="Filter Dokter"
          >
            <option value="all">Semua Dokter (5 Dokter)</option>
            {DOCTORS.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="slot-list" style={{ marginTop: 18 }}>
        {visible.map((item) => {
          const doc = DOCTORS.find((d) => d.id === item.doctorId);
          const conflict =
            item.status === 'pending'
              ? detectConflict({
                  appointments,
                  doctorId: item.doctorId,
                  date: item.date,
                  startTime: item.startTime,
                  endTime: item.endTime,
                  excludeId: item.id,
                })
              : { hasConflict: false };

          const badgeCls =
            item.status === 'confirmed'
              ? 'badge-confirmed'
              : item.status === 'pending'
              ? 'badge-pending'
              : 'badge-revision';

          return (
            <div key={item.id} className={`slot-card status-${item.status}`} style={{ flexDirection: 'column', alignItems: 'stretch' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <div className="time-pill">
                    <div className="time-pill-start">{item.startTime}</div>
                    <div className="time-pill-end">{item.endTime} WIB</div>
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 15 }}>{item.patientName}</strong>
                      <span className={`badge ${badgeCls}`}>• {getStatusLabel(item.status)}</span>
                    </div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--sage-primary)', marginTop: 3 }}>
                      {doc?.name} {doc?.isByCall ? '(By Call)' : ''}
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <Clock size={13} />
                      <span>
                        {formatIndonesianDate(item.date)} • {item.purpose}
                      </span>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  {item.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => onApproveProposal(item.id)}
                      >
                        <Check size={14} />
                        <span>Setujui</span>
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger-outline btn-sm"
                        onClick={() => onRequestRevision(item)}
                      >
                        <RotateCcw size={14} />
                        <span>Minta Penyesuaian</span>
                      </button>
                    </>
                  )}
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => onSelectAppointment(item)}
                  >
                    <Eye size={14} />
                    <span>Detail</span>
                  </button>
                </div>
              </div>

              {conflict.hasConflict && (
                <div className="alert-box danger" style={{ marginTop: 8, fontSize: 12 }}>
                  <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>
                    <strong>Terdeteksi Bentrok:</strong> {conflict.reason} (Persetujuan akan ditolak sistem;
                    pilih <strong>Minta Penyesuaian</strong>.)
                  </span>
                </div>
              )}

              {item.status === 'needs_revision' && item.revisionReason && (
                <div className="alert-box danger" style={{ marginTop: 8, fontSize: 12 }}>
                  <span>
                    <strong>Alasan Dikembalikan FO:</strong> "{item.revisionReason}"
                  </span>
                </div>
              )}
            </div>
          );
        })}

        {visible.length === 0 && (
          <div className="card" style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)' }}>
            Tidak ada data pengajuan yang sesuai dengan filter.
          </div>
        )}
      </div>
    </div>
  );
}
