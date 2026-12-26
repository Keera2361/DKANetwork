import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Container, Form, InputGroup, Badge, Dropdown } from 'react-bootstrap';
import {
  FaHome,
  FaBell,
  FaClipboardList,
  FaLock,
  FaSearch,
  FaShieldAlt,
  FaUserShield,
  FaCog,
  FaSignOutAlt,
  FaUser,
  FaBullhorn,
} from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import api from '../../services/api';

export default function Navbar({ onSearch }) {
  const { user, logout } = useAuth();
  const socket = useSocket();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    api
      .get('/notifications')
      .then(({ data }) => setUnreadCount(data.unreadCount || 0))
      .catch(() => {});
  }, [user?._id, location.pathname]);

  useEffect(() => {
    if (!socket) return;
    const handler = () => setUnreadCount((c) => c + 1);
    socket.on('notification:new', handler);
    return () => socket.off('notification:new', handler);
  }, [socket]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (onSearch) {
      onSearch(searchQuery);
    } else {
      navigate(`/?q=${encodeURIComponent(searchQuery)}`);
    }
  };

  const navItemClass = (path) =>
    `d-flex flex-column align-items-center text-decoration-none px-2 py-1 rounded ${
      location.pathname === path ? 'text-white bg-white bg-opacity-10' : 'text-white-50'
    }`;

  return (
    <>
      <header className="dkac-navbar sticky-top py-2">
        <Container fluid="xl" className="d-flex align-items-center justify-content-between gap-3">
          <Link to="/" className="d-flex align-items-center gap-2 text-decoration-none text-white">
            <img
              src="/dkac-emblem.png"
              alt="DKAC Emblem"
              style={{ width: 38, height: 38, borderRadius: '50%', objectFit: 'cover', border: '2px solid #10b981' }}
            />
            <div className="lh-1">
              <div className="fw-bold" style={{ fontSize: '0.95rem' }}>
                DR. KALAIGNAR ACADEMIC NETWORK
              </div>
              <small className="text-white-50" style={{ fontSize: '0.72rem' }}>
                DKAC • Verified Campus Network
              </small>
            </div>
          </Link>

          <Form onSubmit={handleSearchSubmit} className="d-none d-md-flex flex-grow-1" style={{ maxWidth: 380 }}>
            <InputGroup size="sm">
              <InputGroup.Text className="bg-dark border-secondary text-white-50">
                <FaSearch />
              </InputGroup.Text>
              <Form.Control
                type="search"
                placeholder="Search students, faculty, notices..."
                className="bg-dark text-white border-secondary"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </InputGroup>
          </Form>

          <nav className="d-none d-lg-flex align-items-center gap-2" style={{ fontSize: '0.75rem' }}>
            <Link to="/" className={navItemClass('/')}>
              <FaHome className="fs-5 mb-1" />
              <span>Home</span>
            </Link>
            <Link to="/notices" className={navItemClass('/notices')}>
              <FaBullhorn className="fs-5 mb-1" />
              <span>Notice Board</span>
            </Link>
            <Link to="/assignments" className={navItemClass('/assignments')}>
              <FaClipboardList className="fs-5 mb-1" />
              <span>Assignments</span>
            </Link>
            <Link to="/messages" className={navItemClass('/messages')}>
              <FaLock className="fs-5 mb-1" />
              <span>Encrypted Chat</span>
            </Link>
            <Link to="/notifications" className={`${navItemClass('/notifications')} position-relative`}>
              <FaBell className="fs-5 mb-1" />
              {unreadCount > 0 && (
                <Badge bg="danger" pill className="position-absolute top-0 end-0" style={{ fontSize: '0.62rem' }}>
                  {unreadCount}
                </Badge>
              )}
              <span>Notifications</span>
            </Link>
            {user?.role === 'admin' && (
              <Link to="/admin" className={navItemClass('/admin')}>
                <FaUserShield className="fs-5 mb-1 text-warning" />
                <span>Admin</span>
              </Link>
            )}
          </nav>

          <div className="d-flex align-items-center gap-2">
            {user?.twoFactorEnabled && (
              <span className="d-none d-xl-inline-flex dkac-verified-pill">
                <FaShieldAlt /> Google 2FA Secured
              </span>
            )}
            <Dropdown align="end">
              <Dropdown.Toggle variant="dark" size="sm" className="d-flex align-items-center gap-2 border-secondary">
                <img
                  src={user?.avatarUrl || '/dkac-emblem.png'}
                  alt={user?.nickname}
                  style={{ width: 26, height: 26, borderRadius: '50%', objectFit: 'cover' }}
                />
                <span className="d-none sm-inline fw-semibold">@{user?.nickname}</span>
              </Dropdown.Toggle>
              <Dropdown.Menu>
                <Dropdown.Item as={Link} to={`/profile/${user?.nickname}`}>
                  <FaUser className="me-2" /> Campus Profile
                </Dropdown.Item>
                <Dropdown.Item as={Link} to="/settings">
                  <FaCog className="me-2" /> Account & Appearance
                </Dropdown.Item>
                {user?.role === 'admin' && (
                  <Dropdown.Item as={Link} to="/admin">
                    <FaUserShield className="me-2" /> Admin Verification Queue
                  </Dropdown.Item>
                )}
                <Dropdown.Divider />
                <Dropdown.Item onClick={logout} className="text-danger">
                  <FaSignOutAlt className="me-2" /> Sign Out
                </Dropdown.Item>
              </Dropdown.Menu>
            </Dropdown>
          </div>
        </Container>
      </header>

      {/* Mobile Bottom Navigation */}
      <nav className="dkac-mobile-bottom-nav d-flex d-lg-none py-2">
        <Link to="/" className="dkac-mobile-nav-item text-center text-decoration-none text-reset small">
          <FaHome className="fs-5 d-block mx-auto" />
          <span style={{ fontSize: '0.7rem' }}>Home</span>
        </Link>
        <Link to="/notices" className="dkac-mobile-nav-item text-center text-decoration-none text-reset small">
          <FaBullhorn className="fs-5 d-block mx-auto" />
          <span style={{ fontSize: '0.7rem' }}>Notices</span>
        </Link>
        <Link to="/assignments" className="dkac-mobile-nav-item text-center text-decoration-none text-reset small">
          <FaClipboardList className="fs-5 d-block mx-auto" />
          <span style={{ fontSize: '0.7rem' }}>Tasks</span>
        </Link>
        <Link to="/messages" className="dkac-mobile-nav-item text-center text-decoration-none text-reset small">
          <FaLock className="fs-5 d-block mx-auto" />
          <span style={{ fontSize: '0.7rem' }}>Chat</span>
        </Link>
        <Link to="/notifications" className="dkac-mobile-nav-item position-relative text-center text-decoration-none text-reset small">
          <FaBell className="fs-5 d-block mx-auto" />
          {unreadCount > 0 && (
            <Badge bg="danger" pill className="dkac-mobile-notification-badge">
              {unreadCount}
            </Badge>
          )}
          <span style={{ fontSize: '0.7rem' }}>Alerts</span>
        </Link>
        <Link to={`/profile/${user?.nickname}`} className="dkac-mobile-nav-item text-center text-decoration-none text-reset small">
          <FaUser className="fs-5 d-block mx-auto" />
          <span style={{ fontSize: '0.7rem' }}>Profile</span>
        </Link>
      </nav>
    </>
  );
}
