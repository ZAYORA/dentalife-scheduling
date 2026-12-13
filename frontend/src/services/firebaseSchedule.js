import {
  browserLocalPersistence,
  browserSessionPersistence,
  onAuthStateChanged,
  setPersistence,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { collection, doc, getDoc, getDocs, onSnapshot, query, runTransaction, where } from 'firebase/firestore';
import { DOCTORS } from '../data/seedData.js';
import { detectConflict, timesOverlap, validateAppointmentInput } from '../utils/scheduleUtils.js';

const allowedStatuses = {
  revise: ['pending'],
  approve: ['pending'],
  resubmit: ['pending', 'needs_revision'],
  edit: ['confirmed'],
  cancel: ['confirmed'],
};

function scheduleFields(input, previous, id, doctorId) {
  const data = { ...input, doctorId };
  const valid = validateAppointmentInput(data);
  const date = new Date(`${data.date}T00:00:00Z`);
  const validTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/;

  if (!valid.valid) throw new Error(valid.message);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date) || !Number.isFinite(+date) ||
      date.toISOString().slice(0, 10) !== data.date ||
      !validTime.test(data.startTime) || !validTime.test(data.endTime)) {
    throw new Error('Periksa kembali tanggal dan jam janji.');
  }
  const doctor = DOCTORS.find((item) => item.id === doctorId);
  if (!doctor) throw new Error('Dokter tidak ditemukan.');

  return {
    doctorId,
    date: data.date,
    startTime: data.startTime,
    endTime: data.endTime,
    patientName: data.patientName.trim(),
    patientRecordNo: previous?.patientRecordNo || data.patientRecordNo?.trim() || `RM-${id}`,
    purpose: data.purpose.trim(),
    room: doctor.roomShort,
  };
}

function reasonText(value) {
  const reason = value?.trim();
  if (!reason) throw new Error('Alasan wajib diisi.');
  return reason;
}

function changeAppointment(action, previous, input, user, id) {
  if (action === 'create' || action === 'submit') {
    const fields = scheduleFields(input, null, id, user.role === 'doctor' ? user.id : input.doctorId);
    return {
      ...fields,
      status: action === 'create' ? 'confirmed' : 'pending',
      createdByRole: user.role,
      createdByName: user.name,
      createdAt: new Date().toISOString(),
      revisionReason: '',
      cancellationReason: '',
      isDummy: true,
    };
  }

  if (!previous || !allowedStatuses[action].includes(previous.status)) {
    throw new Error('Status janji sudah berubah atau janji tidak ditemukan.');
  }
  if (['approve', 'revise', 'resubmit'].includes(action) &&
      previous.createdByRole !== 'doctor') {
    throw new Error('Janji ini tidak berasal dari pengajuan dokter.');
  }

  switch (action) {
    case 'edit':
      return { ...previous, ...scheduleFields(input, previous, id, input.doctorId) };
    case 'resubmit':
      return {
        ...previous, ...scheduleFields(input, previous, id, user.id),
        status: 'pending', revisionReason: '',
      };
    case 'approve':
      return { ...previous, status: 'confirmed', revisionReason: '', approvedBy: user.name };
    case 'revise':
      return { ...previous, status: 'needs_revision', revisionReason: reasonText(input.reason) };
    case 'cancel':
      return { ...previous, status: 'cancelled', cancellationReason: reasonText(input.reason) };
  }
}

const dayId = ({ date, doctorId }) => `${date}--${doctorId}`;

export function createFirebaseSchedule({ auth, db }) {
  const appointments = collection(db, 'appointments');
  const appointmentQuery = (user) => user.role === 'doctor'
    ? query(appointments, where('doctorId', '==', user.id))
    : appointments;

  async function staffProfile(account) {
    if (!account) return null;
    const snapshot = await getDoc(doc(db, 'staff', account.uid));
    const profile = snapshot.data();

    if (profile?.role === 'admin' && profile.name?.trim()) {
      return { id: account.uid, role: 'admin', name: profile.name, initials: profile.initials || 'FO' };
    }

    const doctor = DOCTORS.find((item) => item.id === profile?.doctorId);
    if (profile?.role === 'doctor' && doctor) {
      const { id, name, initials, shortName, specialization, room, roomShort, practiceHours, isByCall } = doctor;
      return { id, name: profile.name || name, initials, shortName, specialization, room, roomShort, practiceHours, isByCall, role: 'doctor' };
    }
    throw new Error('Akun ini belum memiliki profil staf yang valid di Firestore.');
  }

  async function write(action, user, { id, ...input } = {}) {
    const doctorAction = action === 'submit' || action === 'resubmit';
    if (!user || user.role !== (doctorAction ? 'doctor' : 'admin')) {
      throw new Error('Akun ini tidak memiliki akses untuk melakukan aksi tersebut.');
    }
    const reference = id ? doc(appointments, id) : doc(appointments);

    return runTransaction(db, async (transaction) => {
      const previous = id ? (await transaction.get(reference)).data() : null;
      if (previous && doctorAction && previous.doctorId !== user.id) throw new Error('Akses pengajuan ditolak.');

      const next = changeAppointment(action, previous, input, user, reference.id);
      next.updatedAt = new Date().toISOString();

      const checkSlot = ['create', 'submit', 'edit', 'resubmit', 'approve'].includes(action);
      const oldDay = previous?.status === 'confirmed' ? dayId(previous) : null;
      const newDay = checkSlot ? dayId(next) : null;
      const schedules = new Map();

      for (const key of new Set([oldDay, newDay].filter(Boolean))) {
        const ref = doc(db, 'bookedDays', key);
        const snapshot = await transaction.get(ref);
        schedules.set(key, { ref, slots: { ...snapshot.data()?.slots } });
      }

      if (checkSlot) {
        const breakCheck = detectConflict({ ...next, appointments: [] });
        if (breakCheck.hasConflict) throw new Error(breakCheck.reason);

        const overlap = Object.entries(schedules.get(newDay).slots).find(([slotId, slot]) =>
          slotId !== reference.id && timesOverlap(next.startTime, next.endTime, slot.startTime, slot.endTime)
        );
        if (overlap) {
          const [, slot] = overlap;
          throw new Error(`Jadwal bentrok dengan slot ${slot.startTime}–${slot.endTime} WIB.`);
        }
      }

      // Reservasi dan janji selalu ditulis dalam transaksi yang sama.
      if (oldDay && oldDay !== newDay) {
        const { ref, slots } = schedules.get(oldDay);
        delete slots[reference.id];
        transaction.set(ref, { date: previous.date, doctorId: previous.doctorId, slots });
      }
      if (next.status === 'confirmed') {
        const { ref, slots } = schedules.get(newDay);
        slots[reference.id] = { startTime: next.startTime, endTime: next.endTime };
        transaction.set(ref, { date: next.date, doctorId: next.doctorId, slots });
      }

      transaction.set(reference, next);
      return { ...next, id: reference.id };
    });
  }

  const list = (snapshot) => snapshot.docs.map((item) => ({ ...item.data(), id: item.id }));

  return {
    async login({ identifier, password, remember }) {
      if (!identifier.includes('@')) throw new Error('Gunakan alamat email akun Firebase.');
      try {
        await setPersistence(auth, remember ? browserLocalPersistence : browserSessionPersistence);
        const { user } = await signInWithEmailAndPassword(auth, identifier, password);
        try {
          return await staffProfile(user);
        } catch (err) {
          await signOut(auth);
          throw err;
        }
      } catch (err) {
        if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found'].includes(err.code)) {
          throw new Error('Email atau kata sandi salah.');
        }
        if (err.code === 'auth/invalid-email') throw new Error('Masukkan alamat email yang valid.');
        throw err;
      }
    },

    logout: () => signOut(auth),
    watchSession(onUser, onError) {
      return onAuthStateChanged(auth, (account) => {
        staffProfile(account).then((profile) => {
          if (auth.currentUser?.uid === account?.uid) onUser(profile);
        }).catch((err) => {
          if (auth.currentUser?.uid === account?.uid) onError(err);
        });
      }, onError);
    },
    async listAppointments(user) {
      return list(await getDocs(appointmentQuery(user)));
    },
    watchAppointments(user, onData, onError) {
      return onSnapshot(appointmentQuery(user), (snapshot) => onData(list(snapshot)), onError);
    },
    write,
  };
}
