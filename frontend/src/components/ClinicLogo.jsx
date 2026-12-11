import React from 'react';

export function ClinicLogo({
  variant = 'sidebar', // 'sidebar' | 'hero' | 'compact'
  subtitle = 'PORTAL DOKTER',
}) {
  if (variant === 'hero') {
    return (
      <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
        <div className="brand-color-bars" aria-hidden="true">
          <span style={{ backgroundColor: 'var(--brand-rose)' }} />
          <span style={{ backgroundColor: 'var(--brand-yellow)' }} />
          <span style={{ backgroundColor: 'var(--brand-sage-soft)' }} />
          <span style={{ backgroundColor: 'var(--brand-blue)' }} />
        </div>
        <img
          src="/dentalife-logo.png"
          alt="Logo Dentalife Family Dental Care"
          style={{
            height: 92,
            width: 'auto',
            objectFit: 'contain',
            display: 'block',
          }}
        />
      </div>
    );
  }

  if (variant === 'compact') {
    return (
      <div
        style={{
          background: '#ffffff',
          borderRadius: 12,
          padding: '6px 10px',
          border: '1px solid var(--border-light)',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <img
          src="/dentalife-logo.png"
          alt="Dentalife"
          style={{ height: 34, width: 'auto', objectFit: 'contain', display: 'block' }}
        />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
      <div
        style={{
          background: '#ffffff',
          borderRadius: 10,
          padding: '4px 7px',
          border: '1px solid var(--border-light)',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <img
          src="/dentalife-logo.png"
          alt="Logo Dentalife"
          style={{ height: 34, width: 'auto', objectFit: 'contain', display: 'block' }}
        />
      </div>
      <div style={{ minWidth: 0 }}>
        <div className="brand-title">dentalife.</div>
        {subtitle && <div className="brand-subtitle">{subtitle}</div>}
      </div>
    </div>
  );
}
