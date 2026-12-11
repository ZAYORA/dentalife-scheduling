import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BriefcaseMedical,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Edit3,
  MessageSquare,
  Send,
  Sparkles,
  Stethoscope,
  User,
  X,
  XCircle,
} from 'lucide-react';
import { DOCTORS, getLocalDateStr, STANDARD_PRACTICE_SLOTS } from '../data/seedData';
import {
  detectConflict,
  formatIndonesianDate,
  getOriginLabel,
  getStatusLabel,
  timeToMinutes,
  timesOverlap,
} from '../utils/scheduleUtils';

function StatusBadge({ status }) {
  const cls =
    status === 'confirmed'
      ? 'badge-confirmed'
      : status === 'pending'
      ? 'badge-pending'
      : 'badge-cancelled';
  return <span className={`badge ${cls}`}>• {getStatusLabel(status)}</span>;
}

function SlotAvailabilityCheck({ appointments, doctorId, date, startTime, endTime, excludeId }) {
  if (!doctorId || !date || !startTime || !endTime) return null;

  const sMin = timeToMinutes(startTime);
  const eMin = timeToMinutes(endTime);
  if (Number.isNaN(sMin) || Number.isNaN(eMin) || eMin <= sMin) {
    return (
      <div className="alert-box danger">
        <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Jam tidak valid:</strong> Jam selesai harus lebih lambat daripada jam mulai.
        </div>
      </div>
    );
  }

  const conflict = detectConflict({ appointments, doctorId, date, startTime, endTime, excludeId });
  if (conflict.hasConflict) {
    return (
      <div className="alert-box danger">
        <AlertTriangle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Peringatan Jadwal Bentrok:</strong> {conflict.reason}
        </div>
      </div>
    );
  }

  return (
    <div className="alert-box success">
      <CheckCircle2 size={17} style={{ flexShrink: 0, marginTop: 1 }} />
      <div>
        <strong>Slot {startTime} – {endTime} Tersedia</strong>
        <div style={{ fontSize: 12, marginTop: 2 }}>
          Tidak ada bentrok jadwal dengan pasien lain atau jam sterilisasi bilik.
        </div>
      </div>
    </div>
  );
}

export function AppointmentDetailModal({
  appointment,
  currentUser,
  onClose,
  onEditByAdmin,
  onCancelByAdmin,
  onOpenDraftWA,
  onFixProposal,
}) {
  if (!appointment) return null;
  const doctor = DOCTORS.find((d) => d.id === appointment.doctorId);
  const isAdmin = currentUser?.role === 'admin';
  const canDoctorFix =
    currentUser?.role === 'doctor' &&
    appointment.doctorId === currentUser.id &&
    (appointment.status === 'pending' || appointment.status === 'needs_revision');

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span className="badge badge-neutral">ID: {appointment.id}</span>
              <StatusBadge status={appointment.status} />
            </div>
            <h3 className="modal-title">Detail Janji Temu Pasien</h3>
            <p className="modal-subtitle">
              Asal pencatatan: <strong>{getOriginLabel(appointment)}</strong>
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Tutup">
            <X size={16} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {appointment.status === 'needs_revision' && appointment.revisionReason && (
            <div className="alert-box danger">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 800, fontSize: 11, textTransform: 'uppercase' }}>
                  Catatan Penolakan / Revisi Admin FO:
                </div>
                <div style={{ marginTop: 3 }}>"{appointment.revisionReason}"</div>
              </div>
            </div>
          )}

          {appointment.status === 'cancelled' && appointment.cancellationReason && (
            <div className="alert-box danger">
              <XCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <div style={{ fontWeight: 800, fontSize: 11, textTransform: 'uppercase' }}>
                  Alasan Pembatalan:
                </div>
                <div style={{ marginTop: 3 }}>"{appointment.cancellationReason}"</div>
                <div style={{ fontSize: 12, marginTop: 4, fontWeight: 600 }}>
                  Slot waktu ini telah dibebaskan dan tersedia kembali.
                </div>
              </div>
            </div>
          )}

          <div
            style={{
              background: 'var(--bg-canvas)',
              border: '1px solid var(--border-light)',
              borderRadius: 12,
              padding: 16,
              display: 'grid',
              gap: 12,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Nama Pasien</span>
              <strong style={{ fontSize: 14 }}>
                {appointment.patientName}{' '}
                {appointment.patientRecordNo && (
                  <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                    ({appointment.patientRecordNo})
                  </span>
                )}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Dokter Pemeriksa</span>
              <strong style={{ fontSize: 14, textAlign: 'right' }}>
                {doctor?.name || '-'}
                {doctor?.isByCall && (
                  <span className="badge badge-bycall" style={{ marginLeft: 6 }}>
                    By Call
                  </span>
                )}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Tanggal & Waktu</span>
              <strong style={{ fontSize: 14 }}>
                {formatIndonesianDate(appointment.date)} • {appointment.startTime} – {appointment.endTime} WIB
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Ruang / Bilik</span>
              <strong style={{ fontSize: 14 }}>{appointment.room || doctor?.roomShort || 'Bilik 01'}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Keperluan / Tindakan</span>
              <strong style={{ fontSize: 14, textAlign: 'right' }}>{appointment.purpose}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Asal Pencatatan</span>
              <span className="badge badge-neutral">{getOriginLabel(appointment)}</span>
            </div>
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'flex-end',
            gap: 8,
            marginTop: 20,
          }}
        >
          {isAdmin && appointment.status === 'confirmed' && (
            <button
              type="button"
              className="btn btn-soft"
              onClick={() => onOpenDraftWA(appointment)}
            >
              <MessageSquare size={15} />
              <span>Buat Draf WA</span>
            </button>
          )}
          {isAdmin && appointment.status !== 'cancelled' && (
            <>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onEditByAdmin(appointment)}
              >
                <Edit3 size={15} />
                <span>Ubah Janji</span>
              </button>
              <button
                type="button"
                className="btn btn-danger-outline"
                onClick={() => onCancelByAdmin(appointment)}
              >
                <XCircle size={15} />
                <span>Batalkan Janji</span>
              </button>
            </>
          )}
          {canDoctorFix && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onFixProposal(appointment)}
            >
              <Edit3 size={15} />
              <span>{appointment.status === 'needs_revision' ? 'Perbaiki Pengajuan' : 'Ubah Pengajuan'}</span>
            </button>
          )}
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}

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
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="brand-icon" style={{ width: 40, height: 40 }}>
              <Calendar size={20} />
            </div>
            <div>
              <h3 className="modal-title">
                {isEdit ? `Perbaiki Pengajuan - ${initialData.patientName}` : 'Formulir Ajukan Janji'}
              </h3>
              <p className="modal-subtitle">
                Sistem Penjadwalan Klinik Dentalife • Koreksi & pengajuan waktu periksa
              </p>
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
            <label className="form-label">Nama Pasien</label>
            <div style={{ position: 'relative' }}>
              <User
                size={16}
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#7d887d' }}
              />
              <input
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
            <label className="form-label">Dokter Pemeriksa</label>
            <div style={{ position: 'relative' }}>
              <Stethoscope
                size={16}
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#7d887d' }}
              />
              <input
                type="text"
                className="form-control"
                style={{ paddingLeft: 36 }}
                value={`${doctor.name} (Otomatis dari Akun Login)`}
                readOnly
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Tanggal Praktik</label>
            <input
              type="date"
              className="form-control"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Jam Mulai</label>
              <input
                type="time"
                className="form-control"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Jam Selesai</label>
              <input
                type="time"
                className="form-control"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Keperluan / Tindakan Medis</label>
            <div style={{ position: 'relative' }}>
              <BriefcaseMedical
                size={16}
                style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#7d887d' }}
              />
              <input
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

export function AdminAppointmentModal({
  isOpen,
  appointments,
  initialData,
  onClose,
  onSubmit,
  onParseWhatsApp,
}) {
  const isEdit = Boolean(initialData?.id);
  const [patientName, setPatientName] = useState('');
  const [doctorId, setDoctorId] = useState(DOCTORS[0].id);
  const [date, setDate] = useState(getLocalDateStr(0));
  const [startTime, setStartTime] = useState('09:00');
  const [endTime, setEndTime] = useState('09:45');
  const [purpose, setPurpose] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Asisten AI parser pesan WhatsApp
  const [showAiBox, setShowAiBox] = useState(false);
  const [waText, setWaText] = useState('');
  const [aiError, setAiError] = useState('');
  const [aiInfo, setAiInfo] = useState('');
  const [simulateAiFail, setSimulateAiFail] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setPatientName(initialData?.patientName || '');
    setDoctorId(initialData?.doctorId || DOCTORS[0].id);
    setDate(initialData?.date || getLocalDateStr(0));
    setStartTime(initialData?.startTime || '09:00');
    setEndTime(initialData?.endTime || '09:45');
    setPurpose(initialData?.purpose || '');
    setError('');
    setWaText('');
    setAiError('');
    setAiInfo('');
  }, [isOpen, initialData]);

  // Daftar ketersediaan slot dokter & tanggal terpilih
  const slotSummary = useMemo(() => {
    const activeForDocDate = appointments.filter(
      (a) =>
        a.id !== initialData?.id &&
        a.doctorId === doctorId &&
        a.date === date &&
        a.status === 'confirmed'
    );
    return STANDARD_PRACTICE_SLOTS.map((slot) => {
      const occupiedBy = activeForDocDate.find((a) =>
        timesOverlap(slot.startTime, slot.endTime, a.startTime, a.endTime)
      );
      return {
        ...slot,
        occupiedBy,
      };
    });
  }, [appointments, doctorId, date, initialData?.id]);

  if (!isOpen) return null;

  const conflict = detectConflict({
    appointments,
    doctorId,
    date,
    startTime,
    endTime,
    excludeId: initialData?.id || null,
  });

  const handleExtractWa = async () => {
    setAiError('');
    setAiInfo('');
    const result = await onParseWhatsApp(waText, { simulateError: simulateAiFail });
    if (!result.ok) {
      setAiError(result.error);
      return;
    }
    const { extracted, intent, source } = result;
    setPatientName(extracted.patientName);
    setDoctorId(extracted.doctorId);
    setDate(extracted.date);
    setStartTime(extracted.startTime);
    setEndTime(extracted.endTime);
    setPurpose(extracted.purpose);
    setAiInfo(`Intent terdeteksi: ${intent} (${source}). Harap periksa data sebelum menyimpan.`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await onSubmit(
        {
          patientName,
          doctorId,
          date,
          startTime,
          endTime,
          purpose,
        },
        initialData?.id || null
      );
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan janji.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 620 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 className="modal-title">
              {isEdit ? `Ubah Janji — ${initialData.patientName}` : 'Tambah Janji Baru (Admin FO)'}
            </h3>
            <p className="modal-subtitle">
              {isEdit
                ? 'Perubahan jadwal langsung tersinkron ke portal dokter terkait'
                : 'Janji yang dibuat Admin otomatis berstatus Terkonfirmasi'}
            </p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose} aria-label="Tutup">
            <X size={16} />
          </button>
        </div>

        {!isEdit && (
          <div
            style={{
              border: '1px solid var(--border-light)',
              borderRadius: 12,
              background: 'var(--bg-canvas)',
              padding: 12,
              marginBottom: 14,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
              <button
                type="button"
                className="link-action"
                onClick={() => setShowAiBox((p) => !p)}
                style={{ fontSize: 13 }}
              >
                <Sparkles size={15} />
                <span>{showAiBox ? 'Tutup Ekstraktor Pesan WhatsApp (AI)' : 'Isi Otomatis dari Pesan WhatsApp Pasien (AI)'}</span>
              </button>
              {showAiBox && (
                <label style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
                  <input
                    type="checkbox"
                    checked={simulateAiFail}
                    onChange={(e) => setSimulateAiFail(e.target.checked)}
                  />
                  Simulasi API lambat/habis
                </label>
              )}
            </div>

            {showAiBox && (
              <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <textarea
                  rows={2}
                  className="form-control"
                  placeholder="Contoh: Halo admin, saya Dewi mau daftar scaling gigi sama drg. Nadhifa besok jam 11.00"
                  value={waText}
                  onChange={(e) => setWaText(e.target.value)}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() =>
                      setWaText('Halo admin, saya Citra mau daftar tambal gigi dengan drg. Natasya besok jam 13.00')
                    }
                  >
                    Isi Contoh Pesan
                  </button>
                  <button type="button" className="btn btn-soft btn-sm" onClick={handleExtractWa}>
                    <Sparkles size={14} />
                    <span>Ekstrak ke Formulir</span>
                  </button>
                </div>
                {aiError && (
                  <div className="alert-box danger" style={{ padding: '8px 10px', fontSize: 12 }}>
                    <AlertCircle size={15} />
                    <span>{aiError}</span>
                  </div>
                )}
                {aiInfo && (
                  <div className="alert-box success" style={{ padding: '8px 10px', fontSize: 12 }}>
                    <CheckCircle2 size={15} />
                    <span>{aiInfo}</span>
                  </div>
                )}
              </div>
            )}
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
            <label className="form-label">Nama Pasien</label>
            <input
              type="text"
              className="form-control"
              placeholder="Masukkan nama lengkap pasien"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              required
            />
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Dokter Pemeriksa (5 Akun)</label>
              <select
                className="form-control"
                value={doctorId}
                onChange={(e) => setDoctorId(e.target.value)}
              >
                {DOCTORS.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Tanggal Praktik</label>
              <input
                type="date"
                className="form-control"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Pemeriksaan ketersediaan slot cepat */}
          <div
            style={{
              background: 'var(--bg-canvas)',
              border: '1px solid var(--border-light)',
              borderRadius: 10,
              padding: '10px 12px',
            }}
          >
            <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-secondary)', marginBottom: 8 }}>
              KETERSEDIAAN SLOT DOKTER PADA {formatIndonesianDate(date, { withDay: false }).toUpperCase()}:
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {slotSummary.map((slot) => {
                const isOccupied = Boolean(slot.occupiedBy);
                const isSelected = startTime === slot.startTime && endTime === slot.endTime;
                return (
                  <button
                    key={slot.startTime}
                    type="button"
                    onClick={() => {
                      setStartTime(slot.startTime);
                      setEndTime(slot.endTime);
                    }}
                    title={isOccupied ? `Terisi: ${slot.occupiedBy.patientName}` : 'Slot kosong — klik untuk pilih'}
                    style={{
                      padding: '5px 9px',
                      borderRadius: 8,
                      fontSize: 11,
                      fontWeight: 700,
                      cursor: 'pointer',
                      border: isSelected ? '1.5px solid var(--sage-primary)' : '1px solid var(--border-light)',
                      background: isOccupied ? 'var(--danger-bg)' : isSelected ? 'var(--sage-primary)' : '#ffffff',
                      color: isOccupied ? 'var(--danger-text)' : isSelected ? '#ffffff' : 'var(--success-text)',
                    }}
                  >
                    {slot.startTime} {isOccupied ? '• Terisi' : '• Kosong'}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="form-row-2">
            <div className="form-group">
              <label className="form-label">Jam Mulai</label>
              <input
                type="time"
                className="form-control"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Jam Selesai</label>
              <input
                type="time"
                className="form-control"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Keperluan / Tindakan Medis</label>
            <input
              type="text"
              className="form-control"
              placeholder="Contoh: Pembersihan Karang Gigi, Kontrol Behel"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              required
            />
          </div>

          <SlotAvailabilityCheck
            appointments={appointments}
            doctorId={doctorId}
            date={date}
            startTime={startTime}
            endTime={endTime}
            excludeId={initialData?.id || null}
          />

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting || conflict.hasConflict}>
              <Clock size={15} />
              <span>{submitting ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Simpan Janji Terkonfirmasi'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ReasonPromptModal({
  isOpen,
  title,
  subtitle,
  placeholder,
  confirmLabel,
  onClose,
  onConfirm,
}) {
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setReason('');
      setError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Alasan wajib diisi sebelum melanjutkan.');
      return;
    }
    setSubmitting(true);
    try {
      await onConfirm(reason.trim());
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal memproses aksi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 className="modal-title">{title}</h3>
            <p className="modal-subtitle">{subtitle}</p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {error && (
          <div className="alert-box danger" style={{ marginBottom: 12 }}>
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div className="form-group">
            <label className="form-label">Alasan (Wajib Diisi)</label>
            <textarea
              rows={3}
              className="form-control"
              placeholder={placeholder}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Batal
            </button>
            <button type="submit" className="btn btn-danger" disabled={submitting}>
              <span>{submitting ? 'Memproses...' : confirmLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function WhatsAppDraftModal({ appointment, draftData, onToggleFallback, onClose }) {
  const [copied, setCopied] = useState(false);

  if (!appointment || !draftData) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draftData.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h3 className="modal-title">Draf Pesan Konfirmasi WhatsApp</h3>
            <p className="modal-subtitle">{draftData.modeLabel}</p>
          </div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <textarea
          readOnly
          rows={9}
          className="form-control"
          value={draftData.text}
          style={{ lineHeight: 1.5, fontSize: 13 }}
        />

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
            marginTop: 14,
            flexWrap: 'wrap',
          }}
        >
          <button type="button" className="btn btn-secondary btn-sm" onClick={onToggleFallback}>
            Uji Fallback Template
          </button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-primary" onClick={handleCopy}>
              {copied ? <Check size={15} /> : <Copy size={15} />}
              <span>{copied ? 'Tersalin!' : 'Salin Pesan'}</span>
            </button>
            <button type="button" className="btn btn-secondary" onClick={onClose}>
              Tutup
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
