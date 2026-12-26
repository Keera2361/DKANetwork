import React, { useEffect, useState } from 'react';
import { Container, Row, Col, Badge, Button, Nav, Modal, Form } from 'react-bootstrap';
import { FaCheck, FaTimes, FaIdCard, FaUserShield } from 'react-icons/fa';
import Navbar from '../components/layout/Navbar';
import api from '../services/api';

export default function AdminDashboard() {
  const [statusTab, setStatusTab] = useState('pending');
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({ pending: 0, approved: 0, rejected: 0, faculty: 0 });
  const [rejectModal, setRejectModal] = useState({ show: false, userId: null, reason: '' });

  const loadData = async () => {
    const [uRes, sRes] = await Promise.all([
      api.get(`/admin/users?status=${statusTab}`),
      api.get('/admin/stats'),
    ]);
    setUsers(uRes.data.users || []);
    setStats(sRes.data.stats || {});
  };

  useEffect(() => {
    loadData().catch(() => {});
  }, [statusTab]);

  const handleVerify = async (id, status, rejectionReason = '') => {
    await api.patch(`/admin/verify/${id}`, { status, rejectionReason });
    setRejectModal({ show: false, userId: null, reason: '' });
    loadData();
  };

  return (
    <div className="dkac-main-wrapper">
      <Navbar />
      <Container fluid="xl" className="py-4">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h3 className="fw-bold mb-1">
              <FaUserShield className="me-2 text-primary" /> Administrator ID Verification Queue
            </h3>
            <small className="text-muted">Verify institutional ID cards before granting campus access.</small>
          </div>
        </div>

        <Row className="g-3 mb-4">
          {[
            { label: 'Pending Review', val: stats.pending, color: 'warning' },
            { label: 'Approved Members', val: stats.approved, color: 'success' },
            { label: 'Rejected', val: stats.rejected, color: 'danger' },
            { label: 'Verified Faculty', val: stats.faculty, color: 'primary' },
          ].map((s) => (
            <Col sm={6} md={3} key={s.label}>
              <div className="dkac-card text-center">
                <div className={`fs-2 fw-bold text-${s.color}`}>{s.val}</div>
                <div className="small text-muted">{s.label}</div>
              </div>
            </Col>
          ))}
        </Row>

        <Nav variant="pills" activeKey={statusTab} onSelect={(k) => setStatusTab(k)} className="mb-3 gap-2">
          <Nav.Item><Nav.Link eventKey="pending">Pending ({stats.pending})</Nav.Link></Nav.Item>
          <Nav.Item><Nav.Link eventKey="approved">Approved ({stats.approved})</Nav.Link></Nav.Item>
          <Nav.Item><Nav.Link eventKey="rejected">Rejected ({stats.rejected})</Nav.Link></Nav.Item>
        </Nav>

        <Row className="g-3">
          {users.length === 0 && (
            <Col xs={12}>
              <div className="dkac-card text-center text-muted py-5">No accounts in "{statusTab}" queue.</div>
            </Col>
          )}
          {users.map((u) => (
            <Col md={6} lg={4} key={u._id}>
              <div className="dkac-card h-100 d-flex flex-column justify-content-between">
                <div>
                  <div className="d-flex justify-content-between align-items-start mb-2">
                    <div>
                      <h5 className="fw-bold mb-0">{u.fullName}</h5>
                      <small className="text-muted">@{u.nickname} • {u.role.toUpperCase()}</small>
                    </div>
                    <Badge bg="info">{u.registerNumber}</Badge>
                  </div>
                  <div className="small text-muted mb-2">
                    <div>{u.collegeName}</div>
                    <div>{u.department} • Batch {u.batch}</div>
                    <div>Phone: {u.phoneNumber}</div>
                    <div>Email: {u.email}</div>
                  </div>
                  {u.idCardUrl && (
                    <a href={u.idCardUrl} target="_blank" rel="noreferrer" className="d-block mb-3">
                      <img
                        src={u.idCardUrl}
                        alt="Student ID"
                        className="img-fluid rounded border"
                        style={{ maxHeight: 160, width: '100%', objectFit: 'cover' }}
                      />
                      <small className="d-block mt-1"><FaIdCard className="me-1" /> View Full ID Card</small>
                    </a>
                  )}
                </div>

                {u.verificationStatus === 'pending' && (
                  <div className="d-flex gap-2">
                    <Button variant="success" size="sm" className="flex-grow-1" onClick={() => handleVerify(u._id, 'approved')}>
                      <FaCheck className="me-1" /> Approve
                    </Button>
                    <Button
                      variant="outline-danger"
                      size="sm"
                      onClick={() => setRejectModal({ show: true, userId: u._id, reason: '' })}
                    >
                      <FaTimes className="me-1" /> Reject
                    </Button>
                  </div>
                )}
              </div>
            </Col>
          ))}
        </Row>

        <Modal show={rejectModal.show} onHide={() => setRejectModal({ show: false, userId: null, reason: '' })}>
          <Modal.Header closeButton><Modal.Title>Decline Verification</Modal.Title></Modal.Header>
          <Modal.Body>
            <Form.Control
              as="textarea"
              rows={3}
              placeholder="Reason (e.g., Blurry ID card photo, mismatched register number)"
              value={rejectModal.reason}
              onChange={(e) => setRejectModal({ ...rejectModal, reason: e.target.value })}
            />
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setRejectModal({ show: false, userId: null, reason: '' })}>Cancel</Button>
            <Button variant="danger" onClick={() => handleVerify(rejectModal.userId, 'rejected', rejectModal.reason)}>
              Confirm Rejection
            </Button>
          </Modal.Footer>
        </Modal>
      </Container>
    </div>
  );
}
