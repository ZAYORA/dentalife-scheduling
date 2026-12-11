import React, { useMemo, useState } from 'react';
import { AlertCircle, BarChart3, Clock, Lightbulb, ShieldAlert } from 'lucide-react';
import { DOCTORS } from '../data/seedData';
import { computeClinicAnalytics, formatIndonesianDate } from '../utils/scheduleUtils';

export function ClinicAnalyticsPage({ appointments }) {
  const [doctorFilter, setDoctorFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');

  const analytics = useMemo(
    () => computeClinicAnalytics(appointments, DOCTORS, { doctorFilter, statusFilter }),
    [appointments, doctorFilter, statusFilter]
  );

  const maxWorkload = Math.max(1, ...analytics.doctorWorkload.map((d) => d.total));
  const maxHourCount = Math.max(1, ...analytics.peakHours.map((h) => h.count));

  return (
    <div>
      <div className="eyebrow">
        <BarChart3 size={13} />
        <span>DASBOR ANALITIK KLINIK • DATA DUMMY / OPERASIONAL TERINTEGRASI</span>
      </div>
      <h1 className="page-heading">Analitik Operasional & Beban Praktik</h1>
      <p className="page-subheading">
        Evaluasi jam sibuk, distribusi beban 5 dokter, pola pembatalan, serta simulasi risiko pembatalan janji.
      </p>

      <div className="alert-box info" style={{ marginTop: 16 }}>
        <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Label Data Dummy:</strong> Sesuai kebijakan privasi pasien Klinik Gigi Dentalife (Tim A26-CS287),
          seluruh indikator dan simulasi prediksi di dasbor ini menggunakan data dummy berlabel jelas.
        </div>
      </div>

      {/* Filter Analitik */}
      <div className="toolbar-card">
        <div className="toolbar-row">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <select
              className="form-control"
              style={{ width: 'auto', minWidth: 230, padding: '8px 12px', fontSize: 13 }}
              value={doctorFilter}
              onChange={(e) => setDoctorFilter(e.target.value)}
              aria-label="Filter Analitik Dokter"
            >
              <option value="all">Semua Dokter (5 Dokter)</option>
              {DOCTORS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>

            <select
              className="form-control"
              style={{ width: 'auto', minWidth: 190, padding: '8px 12px', fontSize: 13 }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              aria-label="Filter Analitik Status"
            >
              <option value="all">Semua Status Janji</option>
              <option value="confirmed">Terkonfirmasi</option>
              <option value="pending">Menunggu Persetujuan</option>
              <option value="needs_revision">Perlu Penyesuaian</option>
              <option value="cancelled">Dibatalkan</option>
            </select>
          </div>

          <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            Menampilkan analisis dari <strong>{analytics.total}</strong> catatan jadwal
          </span>
        </div>
      </div>

      {/* KPI Ringkas */}
      <div className="kpi-grid">
        <div className="kpi-card">
          <div className="kpi-label">Total Catatan Jadwal</div>
          <div className="kpi-value">{analytics.total}</div>
          <div className="kpi-note">{analytics.confirmed} Terkonfirmasi</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Jam Paling Sibuk</div>
          <div className="kpi-value" style={{ color: 'var(--sage-primary)' }}>
            {analytics.busiestHour ? analytics.busiestHour.hour : '-'}
          </div>
          <div className="kpi-note">
            {analytics.busiestHour ? `${analytics.busiestHour.count} janji aktif` : 'Belum ada data'}
          </div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Rasio Pembatalan</div>
          <div className="kpi-value" style={{ color: 'var(--danger-text)' }}>
            {analytics.cancellationRate}%
          </div>
          <div className="kpi-note">{analytics.cancelled} janji dibatalkan</div>
        </div>
        <div className="kpi-card">
          <div className="kpi-label">Menunggu & Revisi</div>
          <div className="kpi-value" style={{ color: 'var(--warning-text)' }}>
            {analytics.pending + analytics.needsRevision}
          </div>
          <div className="kpi-note">
            {analytics.pending} menunggu • {analytics.needsRevision} revisi
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        {/* Beban per Dokter (5 Dokter) */}
        <div className="card" style={{ padding: 20 }}>
          <h2 className="section-title" style={{ marginBottom: 4 }}>
            Beban Praktik per Dokter (5 Akun)
          </h2>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 18px' }}>
            Perbandingan jumlah janji terkonfirmasi, menunggu, dan dibatalkan untuk setiap dokter.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {analytics.doctorWorkload.map((item) => {
              const pct = Math.round((item.total / maxWorkload) * 100);
              return (
                <div key={item.doctorId}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, marginBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <strong>{item.name}</strong>
                      {item.isByCall && <span className="badge badge-bycall">By Call</span>}
                    </div>
                    <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>
                      {item.total} janji ({item.confirmed} aktif)
                    </span>
                  </div>
                  <div
                    style={{
                      height: 10,
                      borderRadius: 999,
                      background: 'var(--bg-subtle)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        borderRadius: 999,
                        background: item.isByCall ? '#9ecdee' : '#577256',
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Jam Sibuk Klinik */}
        <div className="card" style={{ padding: 20 }}>
          <h2 className="section-title" style={{ marginBottom: 4 }}>
            Pola Jam Sibuk Klinik
          </h2>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 18px' }}>
            Distribusi kepadatan janji pasien berdasarkan jam mulai praktik.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {analytics.peakHours.map((h) => {
              const pct = Math.round((h.count / maxHourCount) * 100);
              const isPeak = analytics.busiestHour && h.hour === analytics.busiestHour.hour;
              return (
                <div key={h.hour} style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <div style={{ width: 58, fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={13} color="#576d55" />
                    <span>{h.hour}</span>
                  </div>
                  <div style={{ flex: 1, height: 12, background: 'var(--bg-subtle)', borderRadius: 999, overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        borderRadius: 999,
                        background: isPeak ? '#ffcb2f' : '#87a085',
                      }}
                    />
                  </div>
                  <div style={{ width: 64, fontSize: 12, fontWeight: 700, textAlign: 'right' }}>
                    {h.count} sesi
                  </div>
                </div>
              );
            })}
            {analytics.peakHours.length === 0 && (
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Tidak ada sesi aktif pada filter ini.</div>
            )}
          </div>
        </div>
      </div>

      {/* Simulasi Prediksi Risiko Pembatalan & Rekomendasi */}
      <div className="dashboard-grid">
        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <ShieldAlert size={18} color="#d97706" />
            <h2 className="section-title" style={{ margin: 0 }}>
              Prediksi Risiko Pembatalan Janji (Simulasi Data Dummy)
            </h2>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '0 0 14px' }}>
            Membantu Admin FO memprioritaskan pengiriman pesan pengingat WhatsApp H-1 kepada pasien.
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {analytics.riskPredictions.map((r) => {
              const badgeCls =
                r.level === 'Tinggi' ? 'badge-cancelled' : r.level === 'Sedang' ? 'badge-pending' : 'badge-confirmed';
              return (
                <div
                  key={r.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'var(--bg-canvas)',
                    border: '1px solid var(--border-light)',
                    flexWrap: 'wrap',
                  }}
                >
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 800 }}>
                      {r.patientName} <span style={{ fontWeight: 500, color: 'var(--text-muted)' }}>• {r.doctorName}</span>
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                      {formatIndonesianDate(r.date, { withDay: false, shortMonth: true })} ({r.startTime}) — {r.reasons}
                    </div>
                  </div>
                  <span className={`badge ${badgeCls}`}>
                    Risiko {r.level} ({r.score}%)
                  </span>
                </div>
              );
            })}
            {analytics.riskPredictions.length === 0 && (
              <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Belum ada janji aktif untuk dievaluasi.</div>
            )}
          </div>
        </div>

        <div className="card" style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <Lightbulb size={18} color="#576d55" />
            <h2 className="section-title" style={{ margin: 0 }}>
              Rekomendasi Operasional Klinik
            </h2>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13, lineHeight: 1.55 }}>
            <div className="alert-box success">
              <span>
                <strong>1. Pengaturan Jam Padat:</strong> Alokasikan pengajuan baru dari jam padat (
                {analytics.busiestHour?.hour || '10:00'}) ke slot sore (15:30 – 16:15) agar beban bilik merata.
              </span>
            </div>
            <div className="alert-box info">
              <span>
                <strong>2. Koordinasi Dokter By Call:</strong> Konfirmasikan ketersediaan{' '}
                <strong>drg. Sp. Ort (by call)</strong> dan <strong>drg. Sp. Pros (by call)</strong>{' '}
                minimal H-1 sebelum mengirim konfirmasi WhatsApp ke pasien.
              </span>
            </div>
            <div className="alert-box warning">
              <span>
                <strong>3. Penurunan Pembatalan:</strong> Kirim draf pesan pengingat WhatsApp untuk janji dengan
                indikator risiko Sedang/Tinggi agar slot kosong bisa segera diisi pasien lain jika batal.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
