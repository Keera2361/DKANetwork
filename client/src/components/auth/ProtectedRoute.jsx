import React from 'react';
import { Navigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Spinner, Container, Card, Button, Badge } from 'react-bootstrap';
import { FaShieldAlt, FaClock, FaSignOutAlt, FaSync } from 'react-icons/fa';

export default function ProtectedRoute({ children, allowPending = false, roles = null }) {
  const { user, loading, logout, refreshUser } = useAuth();

  if (loading) {
    return (
      <div className="min-vh-100 d-flex align-items-center justify-content-center">
        <Spinner animation="border" variant="primary" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  if (!allowPending && user.role !== 'admin' && user.verificationStatus !== 'approved') {
    return (
      <Container className="py-5">
        <Card className="dkac-card mx-auto text-center p-4" style={{ maxWidth: 540 }}>
          <div className="mb-3">
            <img src="/dkac-emblem.png" alt="DKAC Emblem" style={{ width: 64, height: 64, borderRadius: '50%' }} />
          </div>
          <h4 className="fw-bold mb-2">Institutional ID Verification Pending</h4>
          <Badge bg={user.verificationStatus === 'rejected' ? 'danger' : 'warning'} text="dark" className="mx-auto mb-3 px-3 py-2">
            <FaClock className="me-1" /> Status: {user.verificationStatus.toUpperCase()}
          </Badge>
          <p className="text-muted mb-3">
            {user.verificationStatus === 'rejected'
              ? `Your ID verification was declined: ${user.rejectionReason || 'Please contact your campus administrator.'}`
              : 'Your Student/Faculty ID Card has been submitted to the DKAC Administrator. Full campus access (feeds, notice board, assignments, and encrypted chat) unlocks immediately upon approval.'}
          </p>
          <div className="d-flex justify-content-center gap-2 flex-wrap">
            <Button variant="primary" onClick={refreshUser}>
              <FaSync className="me-1" /> Check Status
            </Button>
            <Button as={Link} to="/settings" variant="outline-secondary">
              <FaShieldAlt className="me-1" /> Account Settings
            </Button>
            <Button variant="outline-danger" onClick={logout}>
              <FaSignOutAlt className="me-1" /> Sign Out
            </Button>
          </div>
        </Card>
      </Container>
    );
  }

  return children;
}
