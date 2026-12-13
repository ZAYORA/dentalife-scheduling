import React, { useState } from 'react';
import {
  BarChart3,
  Calendar,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Search,
  UsersRound,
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
  historyQuery,
  onHistoryQueryChange,
  onSearch,
  pendingBadgeCount = 0,
  revisionBadgeCount = 0,
  children,
}) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isAdmin = user.role === 'admin';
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
    { id: 'schedule', label: 'Jadwal Praktik', icon: Calendar },
    {
      id: 'approvals',
      label: 'Pengajuan Janji',
      icon: ClipboardCheck,
      badge: pendingBadgeCount,
    },
    { id: 'history', label: 'Riwayat & Pasien', icon: UsersRound },
    { id: 'analytics', label: 'Analitik Klinik', icon: BarChart3 },
  ];

  const navItems = isAdmin ? adminNav : doctorNav;
  const portalSubtitle = isAdmin ? 'KLINIK GIGI TERPADU' : 'PORTAL DOKTER';

  const handleNavClick = (id) => {
    onSelectTab(id);
    setMobileMenuOpen(false);
  };

  return (
    <div className={`app-shell ${isAdmin ? 'admin-shell' : 'doctor-shell'}`}>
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

          {isAdmin && <div className="nav-caption">Menu Operasional</div>}
          <nav className="sidebar-nav" aria-label="Navigasi utama">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item ${activeTab === item.id ? 'active' : ''}`}
                  aria-current={activeTab === item.id ? 'page' : undefined}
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
            {isAdmin ? (
              <form className="topbar-search" onSubmit={(event) => { event.preventDefault(); onSearch(); }}>
                <label className="search-field">
                  <Search size={17} aria-hidden="true" />
                  <input type="search" aria-label="Cari pasien, dokter, atau tanggal"
                    placeholder="Cari pasien, dokter, atau tanggal..."
                    value={historyQuery} onChange={(event) => onHistoryQueryChange(event.target.value)} />
                </label>
              </form>
            ) : (
              <div className="topbar-identity">
                <div className="topbar-title">{user.name}</div>
                <div className="topbar-meta"><Calendar size={13} /> {todayLabel}</div>
              </div>
            )}
          </div>

          <div className="topbar-right">
            <button type="button" className="btn btn-primary" onClick={onPrimaryAction}>
              <Plus size={16} />
              <span>{isAdmin ? 'Tambah Janji' : 'Ajukan Janji'}</span>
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
