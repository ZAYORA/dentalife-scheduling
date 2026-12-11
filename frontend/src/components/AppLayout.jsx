import React, { useState } from 'react';
import {
  BarChart3,
  Calendar,
  CalendarPlus,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  PlusCircle,
  X,
} from 'lucide-react';
import { ClinicLogo } from './ClinicLogo';
import { formatIndonesianDate } from '../utils/scheduleUtils';
import { getLocalDateStr } from '../data/seedData';

export function AppLayout({
  user,
  activeTab,
  onSelectTab,
  onLogout,
  onPrimaryAction,
  pendingBadgeCount = 0,
  revisionBadgeCount = 0,
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const todayLabel = formatIndonesianDate(getLocalDateStr(0));

  const doctorNav = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'schedule', label: 'Jadwal Saya', icon: Calendar },
    {
      id: 'proposals',
      label: 'Pengajuan Janji Saya',
      icon: ClipboardCheck,
      badge: revisionBadgeCount,
    },
  ];

  const adminNav = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'schedule', label: 'Jadwal Klinik', icon: Calendar },
    {
      id: 'approvals',
      label: 'Pengajuan Dokter',
      icon: ClipboardCheck,
      badge: pendingBadgeCount,
    },
    { id: 'analytics', label: 'Analitik Klinik', icon: BarChart3 },
  ];

  const navItems = user.role === 'admin' ? adminNav : doctorNav;
  const portalSubtitle = user.role === 'admin' ? 'PORTAL ADMIN FO' : 'PORTAL DOKTER';

  const handleNavClick = (id) => {
    onSelectTab(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className="app-shell">
      {mobileMenuOpen && (
        <div className="mobile-backdrop" onClick={() => setMobileMenuOpen(false)} />
      )}

      <aside className={`sidebar ${mobileMenuOpen ? 'open' : ''}`}>
        <div>
          <div className="sidebar-brand" style={{ justifyContent: 'space-between' }}>
            <ClinicLogo subtitle={portalSubtitle} />
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Tutup menu"
            >
              <X size={18} />
            </button>
          </div>

          <nav className="sidebar-nav" aria-label="Navigasi utama">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                  onClick={() => handleNavClick(item.id)}
                >
                  <span className="nav-item-left">
                    <Icon size={18} />
                    <span>{item.label}</span>
                  </span>
                  {item.badge > 0 && <span className="nav-badge">{item.badge}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="avatar-circle">{user.initials}</div>
            <div style={{ minWidth: 0 }}>
              <div className="user-card-name">{user.name}</div>
              <div className="user-card-role">
                {user.role === 'admin' ? 'Admin Front Office' : user.specialization}
              </div>
            </div>
          </div>

          <button type="button" className="btn-logout" onClick={onLogout}>
            <LogOut size={16} />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Buka menu"
            >
              <Menu size={20} />
            </button>
            <div style={{ minWidth: 0 }}>
              <div className="topbar-title">{user.name}</div>
              <div className="topbar-meta">
                <Calendar size={13} />
                <span>{todayLabel}</span>
                <span>•</span>
                <span>
                  {user.role === 'admin' ? 'Manajemen Jadwal 5 Dokter' : user.room || 'Jadwal Praktik'}
                </span>
              </div>
            </div>
          </div>

          <div className="topbar-right">
            <button type="button" className="btn btn-primary" onClick={onPrimaryAction}>
              {user.role === 'admin' ? <CalendarPlus size={16} /> : <PlusCircle size={16} />}
              <span>{user.role === 'admin' ? '+ Tambah Janji' : '+ Ajukan Janji'}</span>
            </button>
            <div className="avatar-circle light" title={user.name}>
              {user.initials}
            </div>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
