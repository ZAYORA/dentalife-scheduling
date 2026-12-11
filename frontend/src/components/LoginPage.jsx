import React, { useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Lock,
  MapPin,
  Star,
  UserCheck,
} from 'lucide-react';
import { USERS, CLINIC_INFO } from '../data/seedData';
import { ClinicLogo } from './ClinicLogo';

export function LoginPage({ onLogin }) {
  const [identifier, setIdentifier] = useState('drg.nadhifa@dentalife.id');
  const [password, setPassword] = useState('DokterGigi*2026');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showAccounts, setShowAccounts] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await onLogin({ identifier, password, remember });
    } catch (err) {
      setError(err.message || 'Gagal masuk ke sistem.');
    } finally {
      setLoading(false);
    }
  };

  const quickFillAccount = (account) => {
    setIdentifier(account.email);
    setPassword(account.password);
    setError('');
  };

  return (
    <div className="login-page">
      {/* Sisi Kiri: Foto Klinik Gigi Dentalife Grand Harvest sesuai desain (tanpa terpotong/zoom) */}
      <div className="login-visual">
        <div className="login-visual-blur" aria-hidden="true" />
        <img
          src="/dentalife-clinic.jpg"
          alt="Klinik Gigi Dentalife Grand Harvest"
          className="login-visual-photo"
        />
        <div className="login-visual-scrim" aria-hidden="true" />

        <div style={{ position: 'relative', zIndex: 3, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <span
            style={{
              background: 'rgba(255,255,255,0.94)',
              color: '#222e22',
              padding: '7px 14px',
              borderRadius: 999,
              fontSize: 12,
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
            }}
          >
            <span style={{ width: 7, height: 7, borderRadius: 999, background: '#ffcb2f' }} />
            <MapPin size={14} color="#577256" />
            <span>Klinik Pusat</span>
            <span style={{ width: 7, height: 7, borderRadius: 999, background: '#de7680' }} />
          </span>

          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <span
              style={{
                background: 'rgba(255,255,255,0.94)',
                color: '#222e22',
                padding: '7px 14px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
              }}
            >
              <Star size={14} color="#ffcb2f" fill="#ffcb2f" />
              <span>Akreditasi Paripurna</span>
            </span>
            <span
              style={{
                width: 32,
                height: 32,
                borderRadius: 999,
                background: 'rgba(255,255,255,0.94)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(0,0,0,0.12)',
              }}
            >
              <BadgeCheck size={18} color="#2a638b" fill="#9ecdee" />
            </span>
          </div>
        </div>

        <div
          style={{
            position: 'relative',
            zIndex: 3,
            background: 'rgba(255,255,255,0.96)',
            color: '#222e22',
            borderRadius: 16,
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            maxWidth: 440,
            boxShadow: '0 10px 28px rgba(0,0,0,0.2)',
          }}
        >
          <ClinicLogo variant="compact" />
          <div>
            <div style={{ fontWeight: 800, fontSize: 14, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span>{CLINIC_INFO.branch}</span>
              <span className="badge badge-pending" style={{ fontSize: 10 }}>
                FAMILY DENTAL
              </span>
            </div>
            <div style={{ fontSize: 12, color: '#536253', marginTop: 3 }}>
              Ruko HD-27 Grand Harvest • RSVP +62 81212 60 9191
            </div>
          </div>
        </div>
      </div>

      {/* Sisi Kanan: Form Login */}
      <div className="login-form-side">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <ClinicLogo variant="compact" />
          <span style={{ fontSize: 12, fontWeight: 600, color: '#536253', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 8, height: 8, borderRadius: 999, background: '#ffcb2f', display: 'inline-block' }} />
            Sistem Klinis Aktif
          </span>
        </div>

        <div className="login-form-box">
          <div style={{ textAlign: 'center', marginBottom: 22 }}>
            <div style={{ display: 'inline-flex', justifyContent: 'center', marginBottom: 8 }}>
              <ClinicLogo variant="hero" />
            </div>
            <h2 style={{ margin: '8px 0 6px', fontSize: 22, fontWeight: 800 }}>Selamat Datang Kembali</h2>
            <p style={{ margin: 0, fontSize: 13, color: '#536253' }}>
              Akses portal dokter & sistem manajemen penjadwalan klinik terpadu
            </p>
          </div>

          {error && (
            <div className="alert-box danger" style={{ marginBottom: 16 }} role="alert">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-group">
              <label className="form-label" htmlFor="login-identifier">
                ID Staf atau Surel Klinis
              </label>
              <input
                id="login-identifier"
                type="text"
                className="form-control"
                placeholder="Contoh: admin@dentalife.id atau DOK-001"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="login-password">
                Kata Sandi
              </label>
              <div style={{ position: 'relative' }}>
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  className="form-control"
                  style={{ paddingRight: 40 }}
                  placeholder="Masukkan kata sandi"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label="Tampilkan atau sembunyikan kata sandi"
                  style={{
                    position: 'absolute',
                    right: 10,
                    top: '50%',
                    transform: 'translateY(-50%)',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    color: '#7d887d',
                    display: 'flex',
                  }}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: 13,
                color: '#5a665a',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                style={{ accentColor: '#576d55', width: 16, height: 16 }}
              />
              <span>Ingat saya di perangkat ini</span>
            </label>

            <button type="submit" className="btn btn-primary" style={{ padding: '12px 16px', fontSize: 14 }} disabled={loading}>
              <Lock size={16} />
              <span>{loading ? 'Memverifikasi...' : 'Masuk ke Sistem'}</span>
            </button>
          </form>

          {/* Panel Akun Demo (1 Admin & 5 Dokter) */}
          <div
            style={{
              marginTop: 22,
              border: '1px solid var(--border-light)',
              borderRadius: 12,
              backgroundColor: 'var(--bg-canvas)',
              overflow: 'hidden',
            }}
          >
            <button
              type="button"
              onClick={() => setShowAccounts((p) => !p)}
              style={{
                width: '100%',
                padding: '10px 14px',
                background: 'none',
                border: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: 700,
                color: 'var(--sage-primary)',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <UserCheck size={15} />
                Pilih Akun Demo Cepat (1 Admin & 5 Dokter)
              </span>
              {showAccounts ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>

            {showAccounts && (
              <div style={{ padding: '0 12px 12px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                {USERS.map((u) => (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => quickFillAccount(u)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 8,
                      padding: '8px 10px',
                      borderRadius: 8,
                      border: '1px solid var(--border-light)',
                      background: '#ffffff',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-main)' }}>
                        {u.name}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        {u.email} ({u.staffId})
                      </div>
                    </div>
                    <span className={`badge ${u.role === 'admin' ? 'badge-confirmed' : u.isByCall ? 'badge-bycall' : 'badge-neutral'}`}>
                      {u.role === 'admin' ? 'Admin' : u.isByCall ? 'Dokter By Call' : 'Dokter'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: 11,
            color: 'var(--text-muted)',
            marginTop: 20,
          }}
        >
          <span>© 2026 Klinik Gigi Dentalife • Tim A26-CS287</span>
          <span>Akses Terenkripsi • 2 Role</span>
        </div>
      </div>
    </div>
  );
}
