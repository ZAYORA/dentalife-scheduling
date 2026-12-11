import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Plus,
  Utensils,
} from 'lucide-react';
import { DOCTORS, getLocalDateStr } from '../data/seedData';
import {
  addDays,
  buildDoctorDailyTimeline,
  formatIndonesianDate,
  getOriginLabel,
  getStatusLabel,
  getWeekDates,
  timeToMinutes,
} from '../utils/scheduleUtils';

function AppointmentCardRow({ appointment, doctor, isAdmin, slotStillFree, onViewDetail, onQuickAdd }) {
  const isCancelled = appointment.status === 'cancelled';
  const badgeCls =
    appointment.status === 'confirmed'
      ? 'badge-confirmed'
      : appointment.status === 'pending'
      ? 'badge-pending'
      : 'badge-cancelled';

  return (
    <div className={`slot-card status-${appointment.status}`}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, minWidth: 0, flex: 1 }}>
        <div className="time-pill">
          <div className="time-pill-start">{appointment.startTime}</div>
          <div className="time-pill-end">{appointment.endTime} WIB</div>
        </div>

        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong
              style={{
                fontSize: 15,
                textDecoration: isCancelled ? 'line-through' : 'none',
                color: isCancelled ? 'var(--text-muted)' : 'var(--text-main)',
              }}
            >
              {appointment.patientName}
            </strong>
            <span className={`badge ${badgeCls}`}>• {getStatusLabel(appointment.status)}</span>
            {isAdmin && doctor && (
              <span className="badge badge-neutral">
                {doctor.name}
                {doctor.isByCall ? ' (By Call)' : ''}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
            <span className="badge badge-neutral">{getOriginLabel(appointment)}</span>
            {appointment.status === 'pending' && (
              <span className="badge badge-neutral">Status Pengajuan</span>
            )}
          </div>

          <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 6 }}>
            {appointment.purpose}
            {isCancelled && appointment.cancellationReason && (
              <span style={{ color: 'var(--danger-text)', marginLeft: 8, fontWeight: 600 }}>
                • Alasan: "{appointment.cancellationReason}"
              </span>
            )}
          </div>

          {isCancelled && slotStillFree && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: 12,
                fontWeight: 700,
                color: 'var(--success-text)',
                marginTop: 6,
              }}
            >
              <CheckCircle2 size={14} />
              <span>Jam slot ini kembali tersedia!</span>
            </div>
          )}
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        {isCancelled && slotStillFree && (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() =>
              onQuickAdd({
                doctorId: appointment.doctorId,
                date: appointment.date,
                startTime: appointment.startTime,
                endTime: appointment.endTime,
              })
            }
          >
            <Plus size={14} />
            <span>{isAdmin ? '+ Tambah Janji' : '+ Ajukan Janji'}</span>
          </button>
        )}
        <button
          type="button"
          className={appointment.status === 'confirmed' && appointment.createdByRole === 'admin' ? 'btn btn-primary btn-sm' : 'btn btn-secondary btn-sm'}
          onClick={() => onViewDetail(appointment)}
        >
          <Eye size={14} />
          <span>Lihat Detail</span>
        </button>
      </div>
    </div>
  );
}

export function ScheduleView({
  currentUser,
  appointments,
  onSelectAppointment,
  onQuickAdd,
}) {
  const isAdmin = currentUser.role === 'admin';
  const today = getLocalDateStr(0);

  const [viewMode, setViewMode] = useState('daily'); // 'daily' | 'weekly'
  const [selectedDate, setSelectedDate] = useState(today);
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'confirmed' | 'pending' | 'cancelled'
  const [doctorFilter, setDoctorFilter] = useState(isAdmin ? 'all' : currentUser.id);

  const activeDoctor = useMemo(() => {
    if (!isAdmin) return currentUser;
    if (doctorFilter === 'all') return null;
    return DOCTORS.find((d) => d.id === doctorFilter) || null;
  }, [isAdmin, currentUser, doctorFilter]);

  const dailyAppointmentsCount = useMemo(() => {
    const list = appointments.filter((a) => {
      const matchDate = a.date === selectedDate;
      const matchDoc = isAdmin
        ? doctorFilter === 'all' || a.doctorId === doctorFilter
        : a.doctorId === currentUser.id;
      return matchDate && matchDoc;
    });
    return {
      all: list.length,
      confirmed: list.filter((a) => a.status === 'confirmed').length,
      pending: list.filter((a) => a.status === 'pending').length,
      cancelled: list.filter((a) => a.status === 'cancelled').length,
    };
  }, [appointments, selectedDate, isAdmin, doctorFilter, currentUser.id]);

  // Untuk mode Harian dengan 1 dokter terpilih (selalu true untuk role dokter)
  const singleDoctorTimeline = useMemo(() => {
    if (!activeDoctor) return null;
    return buildDoctorDailyTimeline({
      appointments,
      doctor: activeDoctor,
      date: selectedDate,
      statusFilter,
    });
  }, [appointments, activeDoctor, selectedDate, statusFilter]);

  // Untuk mode Harian Admin saat memilih "Semua Dokter"
  const allDoctorsDailyList = useMemo(() => {
    if (!isAdmin || activeDoctor) return [];
    return appointments
      .filter((a) => {
        const matchDate = a.date === selectedDate;
        const matchStatus = statusFilter === 'all' || a.status === statusFilter;
        return matchDate && matchStatus;
      })
      .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  }, [isAdmin, activeDoctor, appointments, selectedDate, statusFilter]);

  // Untuk mode Mingguan
  const weekDays = useMemo(() => getWeekDates(selectedDate), [selectedDate]);

  return (
    <div>
      <div className="eyebrow">
        <CalendarDays size={13} />
        <span>{isAdmin ? 'MANAJEMEN JADWAL KLINIK • 5 DOKTER' : 'JADWAL PRAKTIK DOKTER'}</span>
      </div>
      <h1 className="page-heading">{isAdmin ? 'Jadwal Praktik Klinik' : 'Jadwal Saya'}</h1>
      <p className="page-subheading">
        {isAdmin
          ? 'Pantau seluruh jadwal 5 dokter, cek ketersediaan slot, ubah atau batalkan janji secara terpusat.'
          : `${currentUser.name} • ${currentUser.specialization}`}
      </p>

      {/* Toolbar Filter & Navigasi */}
      <div className="toolbar-card">
        <div className="toolbar-row">
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
            <div className="segmented-control">
              <button
                type="button"
                className={`segmented-btn ${viewMode === 'daily' ? 'active' : ''}`}
                onClick={() => setViewMode('daily')}
              >
                <Calendar size={14} />
                <span>Harian</span>
              </button>
              <button
                type="button"
                className={`segmented-btn ${viewMode === 'weekly' ? 'active' : ''}`}
                onClick={() => setViewMode('weekly')}
              >
                <CalendarDays size={14} />
                <span>Mingguan</span>
              </button>
            </div>

            {isAdmin && (
              <select
                aria-label="Filter Dokter"
                className="form-control"
                style={{ width: 'auto', minWidth: 230, padding: '8px 12px', fontSize: 13 }}
                value={doctorFilter}
                onChange={(e) => setDoctorFilter(e.target.value)}
              >
                <option value="all">Semua Dokter (5 Dokter)</option>
                {DOCTORS.map((doc) => (
                  <option key={doc.id} value={doc.id}>
                    {doc.name}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="filter-chips">
            <span style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-muted)' }}>FILTER:</span>
            <button
              type="button"
              className={`filter-chip ${statusFilter === 'all' ? 'active' : ''}`}
              onClick={() => setStatusFilter('all')}
            >
              Semua ({dailyAppointmentsCount.all})
            </button>
            <button
              type="button"
              className={`filter-chip ${statusFilter === 'confirmed' ? 'active' : ''}`}
              onClick={() => setStatusFilter('confirmed')}
            >
              Terkonfirmasi ({dailyAppointmentsCount.confirmed})
            </button>
            <button
              type="button"
              className={`filter-chip ${statusFilter === 'pending' ? 'active' : ''}`}
              onClick={() => setStatusFilter('pending')}
            >
              Menunggu ({dailyAppointmentsCount.pending})
            </button>
            <button
              type="button"
              className={`filter-chip ${statusFilter === 'cancelled' ? 'active' : ''}`}
              onClick={() => setStatusFilter('cancelled')}
            >
              Dibatalkan ({dailyAppointmentsCount.cancelled})
            </button>
          </div>
        </div>

        <div className="toolbar-row">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSelectedDate((d) => addDays(d, viewMode === 'weekly' ? -7 : -1))}
              aria-label="Sebelumnya"
            >
              <ChevronLeft size={16} />
            </button>
            <input
              type="date"
              className="form-control"
              style={{ width: 'auto', padding: '7px 12px', fontSize: 13, fontWeight: 700 }}
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            />
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => setSelectedDate((d) => addDays(d, viewMode === 'weekly' ? 7 : 1))}
              aria-label="Berikutnya"
            >
              <ChevronRight size={16} />
            </button>
            <button
              type="button"
              className="btn btn-soft btn-sm"
              onClick={() => setSelectedDate(today)}
            >
              Hari Ini
            </button>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-main)', marginLeft: 4 }}>
              {formatIndonesianDate(selectedDate)}
            </span>
          </div>

          <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
            *Dapat memilih tanggal sebelumnya untuk melihat riwayat janji lampau
          </span>
        </div>
      </div>

      {/* Konten Harian */}
      {viewMode === 'daily' && activeDoctor && singleDoctorTimeline && (
        <div style={{ marginTop: 18 }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
              marginBottom: 14,
              fontSize: 13,
              color: 'var(--text-secondary)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <Clock size={15} />
              <strong>Praktik: {activeDoctor.practiceHours}</strong>
              <span>•</span>
              <span>{activeDoctor.room}</span>
              {activeDoctor.isByCall && <span className="badge badge-bycall">Dokter By Call</span>}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 12, fontWeight: 700 }}>
              <span style={{ color: 'var(--success-text)' }}>• {singleDoctorTimeline.stats.confirmed} Terjadwal</span>
              <span style={{ color: 'var(--warning-text)' }}>• {singleDoctorTimeline.stats.pending} Menunggu</span>
              <span style={{ color: 'var(--text-muted)' }}>• {singleDoctorTimeline.stats.availableSlots} Slot Luang</span>
            </div>
          </div>

          <div className="slot-list">
            {singleDoctorTimeline.items.map((item, idx) => {
              if (item.kind === 'break') {
                return (
                  <div key={`break-${idx}`} className="break-banner">
                    <Utensils size={15} />
                    <span>
                      {item.startTime} - {item.endTime} WIB — {item.label}
                    </span>
                  </div>
                );
              }

              if (item.kind === 'empty') {
                return (
                  <div key={`empty-${item.slot.startTime}`} className="slot-card slot-empty">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                      <div className="time-pill">
                        <div className="time-pill-start">{item.slot.startTime}</div>
                        <div className="time-pill-end">{item.slot.endTime} WIB</div>
                      </div>
                      <div>
                        <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--success-text)' }}>
                          • Slot Kosong (Tersedia)
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                          Durasi praktik 45 menit siap untuk reservasi pasien.
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() =>
                        onQuickAdd({
                          doctorId: activeDoctor.id,
                          date: selectedDate,
                          startTime: item.slot.startTime,
                          endTime: item.slot.endTime,
                        })
                      }
                    >
                      <Plus size={14} />
                      <span>{isAdmin ? '+ Tambah Janji' : '+ Ajukan Janji'}</span>
                    </button>
                  </div>
                );
              }

              return (
                <AppointmentCardRow
                  key={item.appointment.id}
                  appointment={item.appointment}
                  doctor={activeDoctor}
                  isAdmin={isAdmin}
                  slotStillFree={item.slotStillFree}
                  onViewDetail={onSelectAppointment}
                  onQuickAdd={onQuickAdd}
                />
              );
            })}

            {singleDoctorTimeline.items.length === 0 && (
              <div className="card" style={{ padding: 24, textAlign: 'center', color: 'var(--text-muted)' }}>
                Tidak ada janji yang cocok dengan filter status pada tanggal ini.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Konten Harian Admin - Semua 5 Dokter */}
      {viewMode === 'daily' && isAdmin && !activeDoctor && (
        <div style={{ marginTop: 18 }}>
          <div className="alert-box info" style={{ marginBottom: 14, fontSize: 13 }}>
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 1 }} />
            <span>
              Menampilkan gabungan jadwal seluruh <strong>5 dokter</strong> pada{' '}
              <strong>{formatIndonesianDate(selectedDate)}</strong>. Pilih dokter tertentu pada dropdown
              di atas untuk melihat slot kosong dan terisi per bilik dokter.
            </span>
          </div>

          <div className="slot-list">
            {allDoctorsDailyList.map((appt) => {
              const doc = DOCTORS.find((d) => d.id === appt.doctorId);
              return (
                <AppointmentCardRow
                  key={appt.id}
                  appointment={appt}
                  doctor={doc}
                  isAdmin
                  slotStillFree={false}
                  onViewDetail={onSelectAppointment}
                  onQuickAdd={onQuickAdd}
                />
              );
            })}
            {allDoctorsDailyList.length === 0 && (
              <div className="card" style={{ padding: 28, textAlign: 'center', color: 'var(--text-muted)' }}>
                Belum ada janji temu pada tanggal ini sesuai filter yang dipilih.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Konten Mingguan */}
      {viewMode === 'weekly' && (
        <div style={{ marginTop: 18 }}>
          <div className="week-grid">
            {weekDays.map((day) => {
              const dayItems = appointments
                .filter((a) => {
                  const matchDate = a.date === day.dateStr;
                  const matchDoc = isAdmin
                    ? doctorFilter === 'all' || a.doctorId === doctorFilter
                    : a.doctorId === currentUser.id;
                  const matchStatus = statusFilter === 'all' || a.status === statusFilter;
                  return matchDate && matchDoc && matchStatus;
                })
                .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

              return (
                <div key={day.dateStr} className={`week-col ${day.dateStr === today ? 'is-today' : ''}`}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderBottom: '1px solid var(--border-light)',
                      paddingBottom: 6,
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 800, color: 'var(--text-main)' }}>
                        {day.dayName}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{day.shortLabel}</div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-soft btn-sm"
                      style={{ padding: '4px 7px' }}
                      title="Buat janji di tanggal ini"
                      onClick={() =>
                        onQuickAdd({
                          doctorId: activeDoctor?.id || DOCTORS[0].id,
                          date: day.dateStr,
                          startTime: '09:00',
                          endTime: '09:45',
                        })
                      }
                    >
                      <Plus size={12} />
                    </button>
                  </div>

                  {dayItems.map((item) => {
                    const doc = DOCTORS.find((d) => d.id === item.doctorId);
                    const borderColor =
                      item.status === 'confirmed'
                        ? 'var(--sage-primary)'
                        : item.status === 'pending'
                        ? 'var(--warning-border)'
                        : 'var(--danger-border)';
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onSelectAppointment(item)}
                        style={{
                          textAlign: 'left',
                          background: 'var(--bg-canvas)',
                          border: '1px solid var(--border-light)',
                          borderLeft: `3px solid ${borderColor}`,
                          borderRadius: 8,
                          padding: '7px 8px',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--sage-primary)' }}>
                          {item.startTime} - {item.endTime}
                        </div>
                        <div
                          style={{
                            fontSize: 12,
                            fontWeight: 700,
                            marginTop: 2,
                            textDecoration: item.status === 'cancelled' ? 'line-through' : 'none',
                          }}
                        >
                          {item.patientName}
                        </div>
                        {isAdmin && (
                          <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>
                            {doc?.shortName}
                          </div>
                        )}
                      </button>
                    );
                  })}

                  {dayItems.length === 0 && (
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center', margin: 'auto 0' }}>
                      Kosong
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
