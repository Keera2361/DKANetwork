import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Container, Row, Col, Button, ListGroup, Badge } from 'react-bootstrap';
import { FaBell, FaBullhorn, FaClipboardList, FaUserPlus, FaLock, FaCheckDouble } from 'react-icons/fa';
import Navbar from '../components/layout/Navbar';
import api from '../services/api';

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [filter, setFilter] = useState('all');

  const loadNotifications = async () => {
    const { data } = await api.get(`/notifications?type=${filter}`);
    setNotifications(data.notifications || []);
  };

  useEffect(() => {
    loadNotifications().catch(() => {});
  }, [filter]);

  const handleMarkAllRead = async () => {
    await api.patch('/notifications/read-all');
    loadNotifications();
  };

  return (
    <div className="dkac-main-wrapper">
      <Navbar />
      <Container fluid="xl" className="py-4">
        <Row className="g-4">
          <Col md={3}>
            <div className="dkac-card p-2">
              <div className="fw-bold small px-2 py-2 text-muted">Notification Filters</div>
              <ListGroup variant="flush" className="small">
                {[
                  { k: 'all', l: 'All Notifications', icon: <FaBell /> },
                  { k: 'circular', l: 'Department Circulars', icon: <FaBullhorn /> },
                  { k: 'assignment', l: 'Academic & Assignments', icon: <FaClipboardList /> },
                  { k: 'social', l: 'Followers & Social', icon: <FaUserPlus /> },
                  { k: 'security', l: 'Security & 2FA Alerts', icon: <FaLock /> },
                ].map((f) => (
                  <ListGroup.Item
                    key={f.k}
                    action
                    active={filter === f.k}
                    onClick={() => setFilter(f.k)}
                    className="border-0 rounded mb-1 d-flex align-items-center gap-2"
                  >
                    {f.icon} {f.l}
                  </ListGroup.Item>
                ))}
              </ListGroup>
            </div>
          </Col>

          <Col md={9}>
            <div className="dkac-card">
              <div className="d-flex justify-content-between align-items-center mb-3">
                <div>
                  <h4 className="fw-bold mb-0">Notifications</h4>
                  <small className="text-muted">Stay updated with verified notices, assignments, peer interactions, and security.</small>
                </div>
                <Button size="sm" variant="outline-secondary" onClick={handleMarkAllRead}>
                  <FaCheckDouble className="me-1" /> Mark all as read
                </Button>
              </div>

              {notifications.length === 0 ? (
                <div className="text-center text-muted py-5">No notifications in this category.</div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n._id}
                    className={`p-3 rounded mb-2 border d-flex justify-content-between align-items-start gap-3 ${
                      n.type === 'security' ? 'bg-warning bg-opacity-10 border-warning' : ''
                    } ${!n.isRead ? 'border-start border-4 border-success' : ''}`}
                  >
                    <div>
                      <div className="fw-bold small">
                        {n.title} {!n.isRead && <Badge bg="success" className="ms-1">New</Badge>}
                      </div>
                      <div className="small text-muted">{n.message}</div>
                      <small className="text-muted" style={{ fontSize: '0.72rem' }}>
                        {new Date(n.createdAt).toLocaleString()}
                      </small>
                    </div>
                    {n.actionUrl && (
                      <Button as={Link} to={n.actionUrl} size="sm" variant="outline-primary">
                        View
                      </Button>
                    )}
                  </div>
                ))
              )}
            </div>
          </Col>
        </Row>
      </Container>
    </div>
  );
}
