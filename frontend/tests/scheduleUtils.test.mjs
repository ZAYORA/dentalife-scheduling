import test from 'node:test';
import assert from 'node:assert/strict';
import { DOCTORS, USERS, createInitialAppointments, getLocalDateStr } from '../src/data/seedData.js';
import {
  buildDoctorDailyTimeline,
  buildWhatsAppDraft,
  computeClinicAnalytics,
  detectConflict,
  parseWhatsAppMessageLocal,
  validateAppointmentInput,
} from '../src/utils/scheduleUtils.js';

test('Memiliki tepat 1 akun Admin dan 5 akun Dokter sesuai ketentuan', () => {
  const admins = USERS.filter((u) => u.role === 'admin');
  assert.equal(admins.length, 1);
  assert.equal(DOCTORS.length, 5);
  assert.deepEqual(
    DOCTORS.map((d) => d.name),
    [
      'drg. Nadhifa Salma',
      'drg. Pradita A. K., Sp. KGA',
      'drg. Natasya Oktaviani Putri',
      'drg. Sp. Ort (by call)',
      'drg. Sp. Pros (by call)',
    ]
  );
});

test('Validasi input menolak nama pasien kosong dan jam selesai sebelum jam mulai', () => {
  const emptyName = validateAppointmentInput({
    patientName: '',
    doctorId: 'dok-1',
    date: '2026-12-11',
    startTime: '09:00',
    endTime: '09:45',
    purpose: 'Scaling',
  });
  assert.equal(emptyName.valid, false);

  const badTime = validateAppointmentInput({
    patientName: 'Budi',
    doctorId: 'dok-1',
    date: '2026-12-11',
    startTime: '11:00',
    endTime: '10:30',
    purpose: 'Scaling',
  });
  assert.equal(badTime.valid, false);
});

test('Deteksi bentrok menolak overlap pada dokter sama namun mengizinkan dokter berbeda', () => {
  const appointments = createInitialAppointments();
  const today = getLocalDateStr(0);

  // drg. Nadhifa Salma (dok-1) sudah punya janji 09:00-09:45 hari ini
  const sameDoctorConflict = detectConflict({
    appointments,
    doctorId: 'dok-1',
    date: today,
    startTime: '09:15',
    endTime: '10:00',
  });
  assert.equal(sameDoctorConflict.hasConflict, true);

  // drg. Natasya Oktaviani Putri (dok-3) kosong pada 09:00-09:45 hari ini -> diizinkan
  const diffDoctorAllowed = detectConflict({
    appointments,
    doctorId: 'dok-3',
    date: today,
    startTime: '09:00',
    endTime: '09:45',
  });
  assert.equal(diffDoctorAllowed.hasConflict, false);

  // Jam istirahat & sterilisasi 12:00-13:00 -> ditolak
  const breakConflict = detectConflict({
    appointments,
    doctorId: 'dok-3',
    date: today,
    startTime: '12:00',
    endTime: '12:45',
  });
  assert.equal(breakConflict.hasConflict, true);
  assert.equal(breakConflict.isBreakConflict, true);
});

test('Slot yang dibatalkan kembali tersedia pada timeline dokter', () => {
  const appointments = createInitialAppointments();
  const today = getLocalDateStr(0);
  const drgPradita = DOCTORS.find((d) => d.id === 'dok-2');

  // Pada seedData, dok-2 punya janji 14:00-14:45 berstatus cancelled (Dimas Aditya)
  const timeline = buildDoctorDailyTimeline({
    appointments,
    doctor: drgPradita,
    date: today,
    statusFilter: 'all',
  });

  const cancelledItem = timeline.items.find(
    (item) => item.kind === 'appointment' && item.appointment.id === 'DNT-449'
  );
  assert.ok(cancelledItem);
  assert.equal(cancelledItem.slotStillFree, true);
});

test('Ekstraktor pesan WhatsApp dan draf konfirmasi menangani input kosong dan fallback', () => {
  const emptyRes = parseWhatsAppMessageLocal('', DOCTORS);
  assert.equal(emptyRes.ok, false);

  const failRes = parseWhatsAppMessageLocal('Halo saya Dewi mau scaling dengan drg Nadhifa besok jam 11.00', DOCTORS, {
    simulateError: true,
  });
  assert.equal(failRes.ok, false);

  const okRes = parseWhatsAppMessageLocal('Halo saya Dewi mau scaling dengan drg Nadhifa besok jam 11.00', DOCTORS);
  assert.equal(okRes.ok, true);
  assert.equal(okRes.extracted.doctorId, 'dok-1');

  const appts = createInitialAppointments();
  const draft = buildWhatsAppDraft(appts[0], DOCTORS[0], { useFallbackOnly: true });
  assert.match(draft.text, /drg\. Nadhifa Salma/);
});

test('Analitik klinik menghitung beban 5 dokter dengan benar', () => {
  const appts = createInitialAppointments();
  const analytics = computeClinicAnalytics(appts, DOCTORS);
  assert.equal(analytics.doctorWorkload.length, 5);
  assert.equal(analytics.total, appts.length);
});
