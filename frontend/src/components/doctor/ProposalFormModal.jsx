import React, { useEffect, useState } from 'react';
import { AlertCircle, BriefcaseMedical, Calendar, Send, Stethoscope, User, X } from 'lucide-react';
import { getLocalDateStr } from '../../data/seedData';
import { detectConflict } from '../../utils/scheduleUtils';
import { SlotAvailabilityCheck } from '../SlotAvailabilityCheck';

export function ProposalFormModal({
  isOpen,
  doctor,
  appointments,
  initialData,
  onClose,
  onSubmit,
}) {
  const isEdit = Boolean(initialData?.id);
  const [patientName, setPatientName] = useState('');
  const [date, setDate] = useState(getLocalDateStr(0));
  const [startTime, setStartTime] = useState('15:30');
  const [endTime, setEndTime] = useState('16:15');
  const [purpose, setPurpose] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setPatientName(initialData?.patientName || '');
    setDate(initialData?.date || getLocalDateStr(0));
    setStartTime(initialData?.startTime || '15:30');
    setEndTime(initialData?.endTime || '16:15');
    setPurpose(initialData?.purpose || '');
    setError('');
  }, [isOpen, initialData]);

  if (!isOpen || !doctor) return null;

  const conflict = detectConflict({
    appointments,
    doctorId: doctor.id,
    date,
    startTime,
    endTime,
    excludeId: initialData?.id || null,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSubmit(
        {
          patientName,
          date,
          startTime,
          endTime,
          purpose,
        },
        initialData?.id || null
      );
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal mengirim pengajuan.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" role="dialog" aria-modal="true" aria-labelledby="proposal-modal-title" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="brand-icon" style={{ width: 40, height: 40 }}>
              <Calendar size={20} />
            </div>
            <div>
              <h3 className="modal-title" id="proposal-modal-title">
                {isEdit ? `Perbaiki Pengajuan - ${initialData.patientName}` : 'Formulir Ajukan Janji'}
              </h3>
              <p className="modal-subtitle">Kirim jadwal kunjungan untuk ditinjau oleh admin.</p>
            </div>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Tutup">
            <X size={16} />
          </button>
        </div>

        {initialData?.status === 'needs_revision' && initialData?.revisionReason && (
          <div className="alert-box danger" style={{ marginBottom: 16 }}>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <div style={{ fontWeight: 800, fontSize: 11, textTransform: 'uppercase' }}>
                Catatan Penolakan / Revisi Admin FO:
              </div>
              <div style={{ marginTop: 3 }}>"{initialData.revisionReason}"</div>
            </div>
          </div>
        )}

        {error && (
          <div className="alert-box danger" style={{ marginBottom: 14 }}>
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label" htmlFor="proposal-patient">Nama Pasien</label>
            <div style={{ position: 'relative' }}>
              <User
                size={16}
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#7d887d' }}
              />
              <input
                id="proposal-patient"
                type="text"
                className="form-control"
                style={{ paddingLeft: 36 }}
                placeholder="Masukkan nama lengkap pasien"
                value={patientName}
                onChange={(e) => setPatientName(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="proposal-doctor">Dokter Pemeriksa</label>
            <div style={{ position: 'relative' }}>
              <Stethoscope
                size={16}
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#7d887d' }}
              />
              <input
                id="proposal-doctor"
                type="text"
                className="form-control"
                style={{ paddingLeft: 36 }}
                value={`${doctor.name} (Otomatis dari Akun Login)`}
                readOnly
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="proposal-date">Tanggal Praktik</label>
            <input
                id="proposal-date"
              type="date"
              className="form-control"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label" htmlFor="proposal-start">Jam Mulai</label>
              <input
                id="proposal-start"
                type="time"
                className="form-control"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="proposal-end">Jam Selesai</label>
              <input
                id="proposal-end"
                type="time"
                className="form-control"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="proposal-purpose">Keperluan / Tindakan Medis</label>
            <div style={{ position: 'relative' }}>
              <BriefcaseMedical
                size={16}
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#7d887d' }}
              />
              <input
                id="proposal-purpose"
                type="text"
                className="form-control"
                style={{ paddingLeft: 36 }}
                placeholder="Contoh: Pembersihan Karang Gigi, Tambal Komposit"
                value={purpose}
                onChange={(e) => setPurpose(e.target.value)}
                required
              />
            </div>
          </div>

          <SlotAvailabilityCheck
            appointments={appointments}
            doctorId={doctor.id}
            date={date}
            startTime={startTime}
            endTime={endTime}
            excludeId={initialData?.id || null}
          />

          <div className="alert-box info" style={{ fontSize: 12 }}>
            <span>
              Setelah dikirim, status otomatis menjadi <strong>Menunggu Persetujuan FO</strong> sebelum
              masuk ke Jadwal Terkonfirmasi.
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Batal
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting || conflict.hasConflict}
            >
              <Send size={15} />
              <span>{submitting ? 'Mengirim...' : 'Kirim Pengajuan'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
