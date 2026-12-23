import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { Feather } from './ui';

interface NavItem { to: string; label: string; icon: string; feather?: boolean }

// Same menu, labels, icons and order as includes/student-sidebar.php and admin/includes/sidebar.php
const STUDENT_NAV: NavItem[] = [
  { to: '/student/temporaryleave', label: 'Temporary Leave', icon: 'fas fa-calendar-alt' },
  { to: '/student/room-details', label: 'My Room Details', icon: 'fas fa-bed' },
  { to: '/student/log-activity', label: 'Log Activities', icon: 'fas fa-cogs' },
  { to: '/student/enquiryandcomplaint', label: 'Raise an Enquiry/Complaint', icon: 'fas fa-cogs' },
];
const ADMIN_NAV: NavItem[] = [
  { to: '/admin/register-student', label: 'Register Student', icon: 'fas fa-user-plus' },
  { to: '/admin/view-students-acc', label: 'View Student Acc.', icon: 'fas fa-user-circle' },
  { to: '/admin/bookings', label: 'Book Hostel', icon: 'fas fa-h-square' },
  { to: '/admin/manage-students', label: 'Hostel Students', icon: 'fas fa-users' },
  { to: '/admin/manage-rooms', label: 'Manage Rooms', icon: 'fas fa-bed' },
  { to: '/admin/manage-courses', label: 'Manage Courses', icon: 'fas fa-book' },
  { to: '/admin/view_leave_applications', label: 'View Leave Applications', icon: 'fas fa-calendar-alt' },
  { to: '/admin/view_enquicompl', label: 'View Enquiries/Complaints', icon: 'fas fa-calendar-alt' },
];

/** Keeps the template's own breakpoint: below 1170px the sidebar becomes the mini sidebar (app-style-switcher.js). */
function useSidebarType() {
  const get = () => (window.innerWidth < 1170 ? 'mini-sidebar' : 'full');
  const [type, setType] = useState(get);
  useEffect(() => {
    const on = () => setType(get());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return type;
}

export function Layout() {
  const { user, logout } = useAuth();
  const role = user!.role;
  const base = `/${role}`;
  const nav = role === 'admin' ? ADMIN_NAV : STUDENT_NAV;
  const sidebarType = useSidebarType();
  const [showSidebar, setShowSidebar] = useState(false);
  const [showTopbar, setShowTopbar] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLLIElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => { setShowSidebar(false); setMenuOpen(false); setShowTopbar(false); window.scrollTo(0, 0); }, [location.pathname]);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false); };
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  async function onLogout(e: React.MouseEvent) {
    e.preventDefault();
    await logout();
    navigate(role === 'admin' ? '/admin' : '/', { replace: true });
  }

  const firstName = user!.name.split(' ')[0];
  const isAdmin = role === 'admin';

  return (
    <div id="main-wrapper" data-theme="light" data-layout="vertical" data-navbarbg="skin6" data-sidebartype={sidebarType}
      data-sidebar-position="fixed" data-header-position="fixed" data-boxed-layout="full"
      className={`${sidebarType === 'mini-sidebar' ? 'mini-sidebar' : ''} ${showSidebar ? 'show-sidebar' : ''}`.trim()}>
      <header className="topbar" data-navbarbg="skin6">
        <nav className="navbar top-navbar navbar-expand-md">
          <div className="navbar-header" data-logobg="skin6">
            <a className="nav-toggler waves-effect waves-light d-block d-md-none" href="#" onClick={(e) => { e.preventDefault(); setShowSidebar((s) => !s); }}>
              <i className={showSidebar ? 'ti-close' : 'ti-menu ti-close'} />
            </a>
            <div className="navbar-brand">
              <Link to={`${base}/dashboard`}>
                <b className="logo-icon">
                  <img src="/assets/images/logo-icon-nav.png" alt="homepage" className="dark-logo" />
                  {!isAdmin && <img src="/assets/images/logo-icon-nav.png" alt="homepage" className="light-logo" />}
                </b>
                <span className="logo-text">
                  {isAdmin ? (
                    <img src="/assets/images/logo-icon-nav.png" alt="homepage" className="dark-logo" />
                  ) : (
                    <>
                      <img src="/assets/images/logo-text-nav.png" alt="homepage" className="dark-logo" />
                      <img src="/assets/images/logo-light-text.png" className="light-logo" alt="homepage" />
                    </>
                  )}
                </span>
              </Link>
            </div>
            <a className="topbartoggler d-block d-md-none waves-effect waves-light" href="#" aria-label="Toggle navigation"
              onClick={(e) => { e.preventDefault(); setShowTopbar((s) => !s); }}>
              <i className="ti-more" />
            </a>
          </div>
          <div className={`navbar-collapse collapse ${showTopbar ? 'show' : ''}`} id="navbarSupportedContent">
            <ul className="navbar-nav float-left mr-auto ml-3 pl-1" />
            <ul className="navbar-nav float-right">
              <li className={`nav-item dropdown ${menuOpen ? 'show' : ''}`} ref={menuRef}>
                <a className="nav-link dropdown-toggle" href="#" aria-haspopup="true" aria-expanded={menuOpen}
                  onClick={(e) => { e.preventDefault(); setMenuOpen((o) => !o); }}>
                  {isAdmin
                    ? <img src="/assets/images/users/download.jpeg" alt="user" className="rounded-circle" width="35" />
                    : <img src="/assets/images/app/student-avatar.png" alt="user" className="rounded-circle" width="40" />}
                  <span className="ml-2 d-none d-lg-inline-block"><span>Hello,</span> <span className="text-dark">{isAdmin ? user!.name : firstName}</span>{' '}
                    <Feather name="chevron-down" className="svg-icon" /></span>
                </a>
                <div className={`dropdown-menu dropdown-menu-right user-dd animated flipInY ${menuOpen ? 'show' : ''}`}>
                  <Link className="dropdown-item" to={`${base}/profile`}><Feather name="user" className="svg-icon mr-2 ml-1" /> My Profile</Link>
                  <div className="dropdown-divider" />
                  <Link className="dropdown-item" to={`${base}/acc-setting`}><Feather name="settings" className="svg-icon mr-2 ml-1" /> Account Setting</Link>
                  <div className="dropdown-divider" />
                  <a className="dropdown-item" href="#" onClick={onLogout}><Feather name="power" className="svg-icon mr-2 ml-1" /> Logout</a>
                </div>
              </li>
            </ul>
          </div>
        </nav>
      </header>

      <aside className="left-sidebar" data-sidebarbg="skin6">
        <div className="scroll-sidebar" data-sidebarbg="skin6">
          <nav className="sidebar-nav">
            <ul id="sidebarnav">
              <SideLink item={{ to: `${base}/dashboard`, label: 'Dashboard', icon: 'home', feather: true }} />
              <li className="list-divider" />
              <li className="nav-small-cap"><span className="hide-menu">Features</span></li>
              {nav.map((n) => <SideLink key={n.to} item={n} />)}
            </ul>
          </nav>
        </div>
      </aside>

      <div className="page-wrapper" style={{ display: 'block' }}>
        <Outlet />
      </div>
    </div>
  );
}

function SideLink({ item }: { item: NavItem }) {
  const { pathname } = useLocation();
  const selected = pathname === item.to || pathname.startsWith(`${item.to}/`);
  return (
    <li className={`sidebar-item ${selected ? 'selected' : ''}`}>
      <NavLink className={`sidebar-link sidebar-link ${selected ? 'active' : ''}`} to={item.to} aria-expanded="false">
        {item.feather ? <Feather name={item.icon} className="feather-icon" /> : <i className={item.icon} />}
        <span className="hide-menu">{item.label}</span>
      </NavLink>
    </li>
  );
}
