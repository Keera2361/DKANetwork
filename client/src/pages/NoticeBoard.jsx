import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Badge, Button, Form, Modal } from 'react-bootstrap';
import { FaBullhorn, FaThumbtack, FaPlus } from 'react-icons/fa';
import Navbar from '../components/layout/Navbar';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function NoticeBoard() {
  const { user } = useAuth();
  const [announcements, setAnnouncements] = useState([]);
  const [department, setDepartment] = useState('All Departments');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    title: '',
    body: '',
    department: user?.department || 'All Departments',
    isUrgent: false,
    isPinned: false,
    eventDate: '',
    venue: '',
  });

  const loadNotices = async () => {
    const { data } = await api.get(`/announcements?department=${encodeURIComponent(department)}`);
    setAnnouncements(data.announcements || []);
  };

  useEffect(() => {
    loadNotices().catch(() => {});
  }, [department]);

  const handlePublish = async (e) => {
    e.preventDefault();
    await api.post('/announcements', form);
    setShowModal(false);
    setForm({ ...form, title: '', body: '', eventDate: '', venue: '' });
    loadNotices();
  };

  const canPublish = user?.role === 'faculty' || user?.role === 'admin';

  return (
    <div className="dkac-main-wrapper">
      <Navbar />
      <Container fluid="xl" className="py-4">
        <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">
          <div>
            <h3 className="fw-bold mb-1">
              <FaBullhorn className="me-2 text-primary" /> Department Notice Board
            </h3>
            <small className="text-muted">Official circulars and academic announcements published by Faculty & HODs.</small>
          </div>
          <div className="d-flex gap-2">
            <Form.Select size="sm" value={department} onChange={(e) => setDepartment(e.target.value)} style={{ width: 240 }}>
              <option value="All Departments">All Departments</option>
              <option value={user?.department}>{user?.department}</option>
              <option value="B.E. Computer Science & Engineering">B.E. Computer Science & Engineering</option>
              <option value="B.E. ECE">B.E. ECE</option>
            </Form.Select>
            {canPublish && (
              <Button variant="primary" size="sm" onClick={() => setShowModal(true)}>
                <FaPlus className="me-1" /> Publish Circular
              </Button>
            )}
          </div>
        </div>

        <Row className="g-3">
          {announcements.length === 0 && (
            <Col xs={12}>
              <div className="dkac-card text-center text-muted py-5">No circulars published for this department yet.</div>
            </Col>
          )}
          {announcements.map((a) => (
            <Col md={6} key={a._id}>
              <div className="dkac-card h-100">
                <div className="d-flex justify-content-between align-items-start mb-2">
                  <div className="d-flex gap-2 flex-wrap">
                    <Badge bg="primary">{a.department}</Badge>
                    {a.isUrgent && <Badge bg="danger">Urgent</Badge>}
                    {a.isPinned && (
                      <Badge bg="warning" text="dark">
                        <FaThumbtack className="me-1" /> Pinned
                      </Badge>
                    )}
                  </div>
                  <small className="text-muted">{new Date(a.createdAt).toLocaleDateString()}</small>
                </div>
                <h5 className="fw-bold">{a.title}</h5>
                <p className="small mb-2" style={{ whiteSpace: 'pre-wrap' }}>{a.body}</p>
                {(a.eventDate || a.venue) && (
                  <div className="small text-muted mb-2">
                    {a.eventDate && <span className="me-3">📅 {a.eventDate}</span>}
                    {a.venue && <span>📍 {a.venue}</span>}
                  </div>
                )}
                <div className="small text-muted border-top pt-2">
                  Published by <strong>{a.author?.fullName}</strong> ({a.author?.role?.toUpperCase()})
                </div>
              </div>
            </Col>
          ))}
        </Row>

        <Modal show={showModal} onHide={() => setShowModal(false)}>
          <Modal.Header closeButton><Modal.Title>Publish Official Circular</Modal.Title></Modal.Header>
          <Form onSubmit={handlePublish}>
            <Modal.Body>
              <Form.Group className="mb-2">
                <Form.Label>Circular Title</Form.Label>
                <Form.Control value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </Form.Group>
              <Form.Group className="mb-2">
                <Form.Label>Target Department</Form.Label>
                <Form.Control value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} required />
              </Form.Group>
              <Form.Group className="mb-2">
                <Form.Label>Details</Form.Label>
                <Form.Control as="textarea" rows={4} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} required />
              </Form.Group>
              <Row className="g-2 mb-2">
                <Col><Form.Control placeholder="Event Date (optional)" value={form.eventDate} onChange={(e) => setForm({ ...form, eventDate: e.target.value })} /></Col>
                <Col><Form.Control placeholder="Venue (optional)" value={form.venue} onChange={(e) => setForm({ ...form, venue: e.target.value })} /></Col>
              </Row>
              <Form.Check type="checkbox" label="Mark as Urgent" checked={form.isUrgent} onChange={(e) => setForm({ ...form, isUrgent: e.target.checked })} />
              <Form.Check type="checkbox" label="Pin to Top" checked={form.isPinned} onChange={(e) => setForm({ ...form, isPinned: e.target.checked })} />
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
              <Button type="submit" variant="primary">Publish Circular</Button>
            </Modal.Footer>
          </Form>
        </Modal>
      </Container>
    </div>
  );
}
