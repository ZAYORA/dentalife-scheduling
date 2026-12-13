import React, { useMemo, useState } from 'react';
import { AlertCircle, Check, ChevronLeft, Sparkles } from 'lucide-react';
import { DOCTORS, getLocalDateStr, STANDARD_PRACTICE_SLOTS } from '../../data/seedData';
import { detectConflict, groupPatientAppointments, timesOverlap } from '../../utils/scheduleUtils';
import { SlotAvailabilityCheck } from '../SlotAvailabilityCheck';

export function AdminAppointmentForm({ appointments, initialData, onClose, onSubmit, onParseWhatsApp, isDemo }) {
  const isEdit = Boolean(initialData?.id);
  const [patientName, setPatientName] = useState(initialData?.patientName || '');
  const [patientRecordNo, setPatientRecordNo] = useState(initialData?.patientRecordNo || '');
  const [patientMode, setPatientMode] = useState(initialData?.patientRecordNo ? 'existing' : 'new');
  const [doctorId, setDoctorId] = useState(initialData?.doctorId || DOCTORS[0].id);
  const [date, setDate] = useState(initialData?.date || getLocalDateStr());
  const [defaultSlot] = useState(() => STANDARD_PRACTICE_SLOTS.find((slot) =>
    !detectConflict({ appointments, doctorId, date, ...slot }).hasConflict
  ) || STANDARD_PRACTICE_SLOTS[0]);
  const [startTime, setStartTime] = useState(initialData?.startTime || defaultSlot.startTime);
  const [endTime, setEndTime] = useState(initialData?.endTime || defaultSlot.endTime);
  const [purpose, setPurpose] = useState(initialData?.purpose || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [showExtractor, setShowExtractor] = useState(false);
  const [waText, setWaText] = useState('');
  const [extracting, setExtracting] = useState(false);
  const [aiResult, setAiResult] = useState(null);

  const patients = useMemo(() => groupPatientAppointments(appointments).filter((patient) => patient.recordNo), [appointments]);
  const slotSummary = STANDARD_PRACTICE_SLOTS.map((slot) => ({
    ...slot,
    occupiedBy: appointments.find((item) =>
      item.id !== initialData?.id && item.doctorId === doctorId && item.date === date &&
      item.status === 'confirmed' && timesOverlap(slot.startTime, slot.endTime, item.startTime, item.endTime)
    ),
  }));

  const conflict = detectConflict({
    appointments, doctorId, date, startTime, endTime, excludeId: initialData?.id,
  });

  const changePatientMode = (mode) => {
    if (mode === patientMode) return;
    setPatientMode(mode);
    setPatientRecordNo('');
    setPatientName('');
  };

  const selectPatient = (recordNo) => {
    setPatientRecordNo(recordNo);
    setPatientName(patients.find((patient) => patient.recordNo === recordNo)?.name || '');
  };

  const handleExtractWa = async () => {
    const text = waText.trim();
    if (!text) {
      setAiResult({ error: 'Masukkan isi pesan WhatsApp terlebih dahulu.' });
      return;
    }
    setExtracting(true);
    setAiResult(null);
    try {
      const result = await onParseWhatsApp(text);
      if (!result.ok || !result.extracted) {
        throw new Error(result.error || 'Data janji belum ditemukan dalam pesan.');
      }

      if (result.intent === 'pembatalan' || result.intent === 'ubah_jadwal') {
        throw new Error('Buka janji yang sudah ada untuk mengubah atau membatalkan jadwal.');
      }
      const extracted = result.extracted;
      if (extracted.patientName) {
        setPatientName(extracted.patientName);
        setPatientMode('new');
        setPatientRecordNo('');
      }
      if (DOCTORS.some((doctor) => doctor.id === extracted.doctorId)) setDoctorId(extracted.doctorId);
      if (extracted.date) setDate(extracted.date);
      if (extracted.startTime) setStartTime(extracted.startTime);
      if (extracted.endTime) setEndTime(extracted.endTime);
      else if (extracted.startTime && result.source === 'Aturan lokal') setEndTime('');
      if (extracted.purpose) setPurpose(extracted.purpose);
      setAiResult({ message: 'Data dari pesan sudah ditambahkan. Periksa isian sebelum menyimpan.' });
    } catch (err) {
      setAiResult({ error: err.message || 'Pesan gagal diproses. Silakan isi jadwal secara manual.' });
    } finally {
      setExtracting(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submitting || extracting || conflict.hasConflict) return;
    setError('');
    setSubmitting(true);
    try {
      await onSubmit({
        patientName, doctorId, date, startTime, endTime, purpose,
        ...(patientRecordNo && { patientRecordNo }),
      }, initialData?.id);
      onClose();
    } catch (err) {
      setError(err.message || 'Gagal menyimpan janji.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="appointment-page">
      <header className="page-intro">
        <button type="button" className="link-action appointment-back" onClick={onClose} disabled={submitting}>
          <ChevronLeft size={15} /> Kembali
        </button>
        <h1 className="page-heading">{isEdit ? 'Ubah Janji Temu Pasien' : 'Form Janji Temu Pasien'}</h1>
        <p className="page-subheading">Isi data pasien, layanan, dan waktu kunjungan.</p>
      </header>
      <form className="appointment-form" onSubmit={handleSubmit}>
        <section className="card form-section" aria-labelledby="appointment-patient-title">
          <div className="form-section-heading">
            <h2 id="appointment-patient-title">Data Pasien</h2>
            {!isEdit && (
              <div className="segmented-control" aria-label="Pilihan pasien">
                <button type="button" className={`segmented-btn ${patientMode === 'existing' ? 'active' : ''}`}
                  aria-pressed={patientMode === 'existing'} onClick={() => changePatientMode('existing')}>Pasien Terdaftar</button>
                <button type="button" className={`segmented-btn ${patientMode === 'new' ? 'active' : ''}`}
                  aria-pressed={patientMode === 'new'} onClick={() => changePatientMode('new')}>Pasien Baru</button>
              </div>
            )}
          </div>
          {!isEdit && patientMode === 'existing' && (
            <div className="form-group">
              <label className="form-label" htmlFor="appointment-patient-record">Pilih Pasien</label>
              <select id="appointment-patient-record" className="form-control" value={patientRecordNo} onChange={(event) => selectPatient(event.target.value)} required>
                <option value="">Pilih dari riwayat janji</option>
                {patients.map((patient) => (
                  <option key={patient.key} value={patient.recordNo}>{patient.name} · {patient.recordNo}</option>
                ))}
              </select>
            </div>
          )}
          <div className="form-row-2">
            <label className="form-group">
              <span className="form-label">Nama Pasien</span>
              <input type="text" className="form-control" value={patientName} placeholder="Nama lengkap pasien"
                onChange={(event) => setPatientName(event.target.value)} readOnly={!isEdit && patientMode === 'existing'} required />
            </label>
            <label className="form-group">
              <span className="form-label">Nomor Pasien</span>
              <input type="text" className="form-control" value={patientRecordNo}
                placeholder="Dibuat saat janji disimpan" readOnly />
            </label>
          </div>

          {!isEdit && (
            <div className="extractor">
              <button type="button" className="link-action" onClick={() => setShowExtractor(!showExtractor)}
                aria-expanded={showExtractor}>
                <Sparkles size={16} /> Isi dari Pesan WhatsApp
              </button>
              {showExtractor && (
                <div className="extractor-body">
                  <label className="form-group">
                    <span className="form-label">Pesan WhatsApp</span>
                    <textarea className="form-control" rows={3} value={waText}
                      onChange={(event) => setWaText(event.target.value)} placeholder="Tempel pesan pasien di sini" />
                  </label>
                  <div className="form-actions">
                    {isDemo && (
                      <button type="button" className="btn btn-secondary btn-sm"
                        onClick={() => setWaText('Halo admin, saya Citra mau daftar tambal gigi dengan drg. Natasya besok jam 13.00')}>
                        Isi Contoh Pesan
                      </button>
                    )}
                    <button type="button" className="btn btn-primary btn-sm" onClick={handleExtractWa} disabled={extracting}>
                      {extracting ? 'Memproses…' : 'Ekstrak ke Formulir'}
                    </button>
                  </div>
                  {aiResult && (
                    <div className={`alert-box ${aiResult.error ? 'danger' : 'success'}`} role="status">
                      {aiResult.error || aiResult.message}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </section>

        <section className="card form-section" aria-labelledby="appointment-doctor-title">
          <div className="form-section-heading"><h2 id="appointment-doctor-title">Layanan &amp; Dokter</h2></div>
          <fieldset className="doctor-options">
            <legend className="form-label">Dokter Pemeriksa</legend>
            <div className="doctor-option-grid">
              {DOCTORS.map((doctor) => (
                <label className={`doctor-option ${doctorId === doctor.id ? 'selected' : ''}`} key={doctor.id}>
                  <span className="avatar-circle light">{doctor.initials}</span>
                  <span><strong>{doctor.shortName}</strong><small>{doctor.specialization}</small></span>
                  <input type="radio" name="doctor" value={doctor.id} checked={doctorId === doctor.id}
                    onChange={() => setDoctorId(doctor.id)} />
                </label>
              ))}
            </div>
          </fieldset>
          <label className="form-group">
            <span className="form-label">Keperluan / Tindakan</span>
            <input type="text" className="form-control" value={purpose}
              placeholder="Contoh: Pembersihan karang gigi" onChange={(event) => setPurpose(event.target.value)} required />
          </label>
        </section>

        <section className="card form-section" aria-labelledby="appointment-time-title">
          <div className="form-section-heading"><h2 id="appointment-time-title">Jadwal Kunjungan</h2></div>
          <div className="appointment-time-grid">
            <div className="appointment-time-inputs">
              <label className="form-group">
                <span className="form-label">Tanggal Kunjungan</span>
                <input type="date" className="form-control" value={date} onChange={(event) => setDate(event.target.value)} required />
              </label>
              <div className="form-row-2">
                <label className="form-group">
                  <span className="form-label">Jam Mulai</span>
                  <input type="time" className="form-control" value={startTime} onChange={(event) => setStartTime(event.target.value)} required />
                </label>
                <label className="form-group">
                  <span className="form-label">Jam Selesai</span>
                  <input type="time" className="form-control" value={endTime} onChange={(event) => setEndTime(event.target.value)} required />
                </label>
              </div>
            </div>
            <div>
              <div className="form-label">Slot Jam Praktik</div>
              <div className="appointment-slot-grid">
                {slotSummary.map((slot) => {
                  const unavailable = Boolean(slot.occupiedBy) || !date;
                  const selected = startTime === slot.startTime && endTime === slot.endTime && !unavailable;
                  return (
                    <button type="button" key={slot.startTime} className={`appointment-slot ${selected ? 'selected' : ''}`}
                      disabled={unavailable} aria-pressed={selected}
                      onClick={() => { setStartTime(slot.startTime); setEndTime(slot.endTime); }}>
                      <strong>{slot.startTime}–{slot.endTime}</strong>
                      <small>{slot.occupiedBy ? 'Terisi' : selected ? 'Dipilih' : 'Tersedia'}</small>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
          <SlotAvailabilityCheck appointments={appointments} doctorId={doctorId} date={date}
            startTime={startTime} endTime={endTime} excludeId={initialData?.id} />
        </section>

        {error && <div className="alert-box danger" role="alert"><AlertCircle size={17} />{error}</div>}
        <div className="form-actions form-submit">
          <button type="button" className="btn btn-secondary" onClick={onClose} disabled={submitting}>Batal</button>
          <button type="submit" className="btn btn-primary" disabled={submitting || extracting || conflict.hasConflict}>
            <Check size={16} />
            {submitting ? 'Menyimpan…' : isEdit ? 'Simpan Perubahan' : 'Simpan Janji Terkonfirmasi'}
          </button>
        </div>
      </form>
    </section>
  );
}
