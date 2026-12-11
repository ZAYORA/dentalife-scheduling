import axios from 'axios';
import { createInitialAppointments, DOCTORS, USERS } from '../data/seedData.js';
import {
  buildWhatsAppDraft,
  detectConflict,
  parseWhatsAppMessageLocal,
  validateAppointmentInput,
} from '../utils/scheduleUtils.js';

const STORAGE_APPT_KEY = 'dentalife_appointments_v1';
const STORAGE_SESSION_KEY = 'dentalife_session_v1';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '';

// Klien Axios siap pakai untuk endpoint Express /api/v1 & PostgreSQL
export const apiClient = axios.create({
  baseURL: API_BASE_URL || undefined,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

function loadLocalAppointments() {
  try {
    const raw = localStorage.getItem(STORAGE_APPT_KEY);
    if (!raw) {
      const seeded = createInitialAppointments();
      localStorage.setItem(STORAGE_APPT_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw);
  } catch {
    return createInitialAppointments();
  }
}

function saveLocalAppointments(list) {
  localStorage.setItem(STORAGE_APPT_KEY, JSON.stringify(list));
}

function generateNextId(list) {
  const nums = list
    .map((a) => {
      const m = String(a.id).match(/DNT-(\d+)/);
      return m ? Number(m[1]) : 440;
    })
    .filter((n) => !Number.isNaN(n));
  const max = nums.length > 0 ? Math.max(...nums) : 450;
  return `DNT-${max + 1}`;
}

export const scheduleService = {
  isRemoteMode() {
    return Boolean(API_BASE_URL);
  },

  getDoctors() {
    return DOCTORS;
  },

  getSavedSession() {
    try {
      const raw = localStorage.getItem(STORAGE_SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return USERS.find((u) => u.id === parsed.id) || null;
    } catch {
      return null;
    }
  },

  async login({ identifier, password, remember }) {
    const cleanId = (identifier || '').trim().toLowerCase();
    if (!cleanId || !password) {
      throw new Error('ID Staf/Surel Klinis dan kata sandi wajib diisi.');
    }

    if (this.isRemoteMode()) {
      const { data } = await apiClient.post('/auth/login', { identifier: cleanId, password });
      if (remember) {
        localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify(data.user));
      }
      return data.user;
    }

    const user = USERS.find(
      (u) => u.email.toLowerCase() === cleanId || u.staffId.toLowerCase() === cleanId
    );
    if (!user) {
      throw new Error('Akun staf atau dokter tidak ditemukan. Periksa ID Staf / Surel Klinis Anda.');
    }
    if (user.password !== password) {
      throw new Error('Kata sandi salah. Silakan coba lagi.');
    }

    if (remember) {
      localStorage.setItem(STORAGE_SESSION_KEY, JSON.stringify({ id: user.id }));
    } else {
      localStorage.removeItem(STORAGE_SESSION_KEY);
    }
    return user;
  },

  logout() {
    localStorage.removeItem(STORAGE_SESSION_KEY);
  },

  async listAppointments(currentUser) {
    if (this.isRemoteMode()) {
      const { data } = await apiClient.get('/appointments');
      return data.appointments;
    }
    const all = loadLocalAppointments();
    if (currentUser?.role === 'doctor') {
      // Dokter hanya boleh melihat jadwal dan pengajuannya sendiri
      return all.filter((a) => a.doctorId === currentUser.id);
    }
    return all;
  },

  async createByAdmin(payload, currentUser) {
    if (currentUser?.role !== 'admin') {
      throw new Error('Hanya Admin Front Office yang dapat langsung menyimpan janji terkonfirmasi.');
    }

    const validation = validateAppointmentInput(payload);
    if (!validation.valid) {
      throw new Error(validation.message);
    }

    if (this.isRemoteMode()) {
      const { data } = await apiClient.post('/appointments', payload);
      return data.appointment;
    }

    const all = loadLocalAppointments();
    const conflict = detectConflict({
      appointments: all,
      doctorId: payload.doctorId,
      date: payload.date,
      startTime: payload.startTime,
      endTime: payload.endTime,
    });
    if (conflict.hasConflict) {
      throw new Error(conflict.reason);
    }

    const doc = DOCTORS.find((d) => d.id === payload.doctorId);
    const now = new Date().toISOString();
    const newAppt = {
      id: generateNextId(all),
      patientName: payload.patientName.trim(),
      patientRecordNo: payload.patientRecordNo?.trim() || `RM-2026-${Math.floor(1000 + Math.random() * 8999)}`,
      doctorId: payload.doctorId,
      date: payload.date,
      startTime: payload.startTime,
      endTime: payload.endTime,
      purpose: payload.purpose.trim(),
      room: payload.room || doc?.roomShort || 'Bilik 01',
      status: 'confirmed',
      createdByRole: 'admin',
      createdByName: currentUser.name,
      revisionReason: '',
      cancellationReason: '',
      isDummy: false,
      createdAt: now,
      updatedAt: now,
    };

    const updated = [newAppt, ...all];
    saveLocalAppointments(updated);
    return newAppt;
  },

  async submitDoctorProposal(payload, currentUser) {
    if (currentUser?.role !== 'doctor') {
      throw new Error('Hanya akun dokter yang dapat mengajukan janji dokter.');
    }

    const doctorPayload = {
      ...payload,
      doctorId: currentUser.id,
    };

    const validation = validateAppointmentInput(doctorPayload);
    if (!validation.valid) {
      throw new Error(validation.message);
    }

    if (this.isRemoteMode()) {
      const { data } = await apiClient.post('/proposals', doctorPayload);
      return data.appointment;
    }

    const all = loadLocalAppointments();
    const conflict = detectConflict({
      appointments: all,
      doctorId: currentUser.id,
      date: doctorPayload.date,
      startTime: doctorPayload.startTime,
      endTime: doctorPayload.endTime,
    });
    if (conflict.hasConflict) {
      throw new Error(conflict.reason);
    }

    const now = new Date().toISOString();
    const newProposal = {
      id: generateNextId(all),
      patientName: doctorPayload.patientName.trim(),
      patientRecordNo:
        doctorPayload.patientRecordNo?.trim() || `RM-2026-${Math.floor(1000 + Math.random() * 8999)}`,
      doctorId: currentUser.id,
      date: doctorPayload.date,
      startTime: doctorPayload.startTime,
      endTime: doctorPayload.endTime,
      purpose: doctorPayload.purpose.trim(),
      room: currentUser.roomShort || 'Bilik 01',
      status: 'pending',
      createdByRole: 'doctor',
      createdByName: currentUser.name,
      revisionReason: '',
      cancellationReason: '',
      isDummy: false,
      createdAt: now,
      updatedAt: now,
    };

    saveLocalAppointments([newProposal, ...all]);
    return newProposal;
  },

  async updateDoctorProposal(id, payload, currentUser) {
    if (currentUser?.role !== 'doctor') {
      throw new Error('Akses ditolak.');
    }
    const all = loadLocalAppointments();
    const target = all.find((a) => a.id === id);
    if (!target || target.doctorId !== currentUser.id) {
      throw new Error('Pengajuan tidak ditemukan pada akun dokter ini.');
    }
    if (target.status !== 'pending' && target.status !== 'needs_revision') {
      throw new Error('Hanya pengajuan berstatus Menunggu atau Perlu Penyesuaian yang dapat diubah.');
    }

    const nextData = {
      ...target,
      patientName: payload.patientName.trim(),
      date: payload.date,
      startTime: payload.startTime,
      endTime: payload.endTime,
      purpose: payload.purpose.trim(),
    };

    const validation = validateAppointmentInput(nextData);
    if (!validation.valid) {
      throw new Error(validation.message);
    }

    const conflict = detectConflict({
      appointments: all,
      doctorId: currentUser.id,
      date: nextData.date,
      startTime: nextData.startTime,
      endTime: nextData.endTime,
      excludeId: id,
    });
    if (conflict.hasConflict) {
      throw new Error(conflict.reason);
    }

    if (this.isRemoteMode()) {
      const { data } = await apiClient.put(`/proposals/${id}`, nextData);
      return data.appointment;
    }

    const updatedItem = {
      ...nextData,
      status: 'pending',
      revisionReason: '',
      updatedAt: new Date().toISOString(),
    };
    saveLocalAppointments(all.map((a) => (a.id === id ? updatedItem : a)));
    return updatedItem;
  },

  async approveProposal(id, currentUser) {
    if (currentUser?.role !== 'admin') {
      throw new Error('Hanya Admin Front Office yang dapat menyetujui pengajuan.');
    }
    if (this.isRemoteMode()) {
      const { data } = await apiClient.post(`/proposals/${id}/approve`);
      return data.appointment;
    }

    const all = loadLocalAppointments();
    const target = all.find((a) => a.id === id);
    if (!target) throw new Error('Pengajuan tidak ditemukan.');

    const conflict = detectConflict({
      appointments: all,
      doctorId: target.doctorId,
      date: target.date,
      startTime: target.startTime,
      endTime: target.endTime,
      excludeId: id,
    });
    if (conflict.hasConflict) {
      throw new Error(
        `Tidak dapat menyetujui pengajuan: ${conflict.reason} Gunakan "Minta Penyesuaian" agar dokter memilih waktu lain.`
      );
    }

    const updatedItem = {
      ...target,
      status: 'confirmed',
      approvedBy: currentUser.name,
      revisionReason: '',
      updatedAt: new Date().toISOString(),
    };
    saveLocalAppointments(all.map((a) => (a.id === id ? updatedItem : a)));
    return updatedItem;
  },

  async requestRevision(id, reason, currentUser) {
    if (currentUser?.role !== 'admin') {
      throw new Error('Hanya Admin Front Office yang dapat meminta penyesuaian.');
    }
    if (!reason || !reason.trim()) {
      throw new Error('Alasan penyesuaian wajib diisi agar dokter mengetahui bagian yang perlu diperbaiki.');
    }
    if (this.isRemoteMode()) {
      const { data } = await apiClient.post(`/proposals/${id}/request-revision`, { reason: reason.trim() });
      return data.appointment;
    }

    const all = loadLocalAppointments();
    const target = all.find((a) => a.id === id);
    if (!target) throw new Error('Pengajuan tidak ditemukan.');

    const updatedItem = {
      ...target,
      status: 'needs_revision',
      revisionReason: reason.trim(),
      updatedAt: new Date().toISOString(),
    };
    saveLocalAppointments(all.map((a) => (a.id === id ? updatedItem : a)));
    return updatedItem;
  },

  async updateAppointmentByAdmin(id, payload, currentUser) {
    if (currentUser?.role !== 'admin') {
      throw new Error('Hanya Admin Front Office yang dapat mengubah jadwal janji.');
    }
    const validation = validateAppointmentInput(payload);
    if (!validation.valid) {
      throw new Error(validation.message);
    }
    if (this.isRemoteMode()) {
      const { data } = await apiClient.put(`/appointments/${id}`, payload);
      return data.appointment;
    }

    const all = loadLocalAppointments();
    const target = all.find((a) => a.id === id);
    if (!target) throw new Error('Janji tidak ditemukan.');

    if (target.status === 'confirmed') {
      const conflict = detectConflict({
        appointments: all,
        doctorId: payload.doctorId,
        date: payload.date,
        startTime: payload.startTime,
        endTime: payload.endTime,
        excludeId: id,
      });
      if (conflict.hasConflict) {
        throw new Error(conflict.reason);
      }
    }

    const doc = DOCTORS.find((d) => d.id === payload.doctorId);
    const updatedItem = {
      ...target,
      patientName: payload.patientName.trim(),
      doctorId: payload.doctorId,
      date: payload.date,
      startTime: payload.startTime,
      endTime: payload.endTime,
      purpose: payload.purpose.trim(),
      room: payload.room || doc?.roomShort || target.room,
      updatedAt: new Date().toISOString(),
    };
    saveLocalAppointments(all.map((a) => (a.id === id ? updatedItem : a)));
    return updatedItem;
  },

  async cancelAppointment(id, reason, currentUser) {
    if (currentUser?.role !== 'admin') {
      throw new Error('Hanya Admin Front Office yang dapat membatalkan janji.');
    }
    if (!reason || !reason.trim()) {
      throw new Error('Alasan pembatalan wajib diisi.');
    }
    if (this.isRemoteMode()) {
      const { data } = await apiClient.post(`/appointments/${id}/cancel`, { reason: reason.trim() });
      return data.appointment;
    }

    const all = loadLocalAppointments();
    const target = all.find((a) => a.id === id);
    if (!target) throw new Error('Janji tidak ditemukan.');

    const updatedItem = {
      ...target,
      status: 'cancelled',
      cancellationReason: reason.trim(),
      updatedAt: new Date().toISOString(),
    };
    saveLocalAppointments(all.map((a) => (a.id === id ? updatedItem : a)));
    return updatedItem;
  },

  async parseWhatsAppMessage(rawText, options = {}) {
    if (this.isRemoteMode()) {
      const { data } = await apiClient.post('/ai/parse-message', { text: rawText });
      return data;
    }
    return parseWhatsAppMessageLocal(rawText, DOCTORS, options);
  },

  async generateConfirmationDraft(appointment, options = {}) {
    if (this.isRemoteMode()) {
      const { data } = await apiClient.post('/ai/draft-confirmation', { appointmentId: appointment.id });
      return data;
    }
    const doctor = DOCTORS.find((d) => d.id === appointment.doctorId);
    return buildWhatsAppDraft(appointment, doctor, options);
  },

  resetDemoData() {
    const fresh = createInitialAppointments();
    saveLocalAppointments(fresh);
    return fresh;
  },
};
