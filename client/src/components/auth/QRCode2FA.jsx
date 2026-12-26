import React, { useState } from 'react';
import { Button, Form, Alert, Badge } from 'react-bootstrap';
import { FaQrcode, FaCheckCircle, FaShieldAlt } from 'react-icons/fa';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export default function QRCode2FA() {
  const { user, setUser } = useAuth();
  const [setupData, setSetupData] = useState(null);
  const [code, setCode] = useState('');
  const [status, setStatus] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(false);

  const handleInitSetup = async () => {
    setLoading(true);
    setStatus({ type: '', text: '' });
    try {
      const { data } = await api.post('/auth/2fa/setup');
      setSetupData(data);
    } catch (err) {
      setStatus({ type: 'danger', text: err.response?.data?.message || 'Failed to initialize 2FA' });
    } finally {
      setLoading(false);
    }
  };

  const handleEnable = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ type: '', text: '' });
    try {
      const { data } = await api.post('/auth/2fa/enable', { code });
      setUser(data.user);
      setSetupData(null);
      setCode('');
      setStatus({ type: 'success', text: data.message });
    } catch (err) {
      setStatus({ type: 'danger', text: err.response?.data?.message || 'Invalid verification code' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="dkac-card">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h5 className="fw-bold mb-1">
            <FaShieldAlt className="me-2 text-success" />
            Google Authenticator (TOTP 2FA)
          </h5>
          <small className="text-muted">
            Protect sign-in and session verification with Time-based One-Time Passwords.
          </small>
        </div>
        <Badge bg={user?.twoFactorEnabled ? 'success' : 'secondary'} className="px-3 py-2">
          {user?.twoFactorEnabled ? '2FA Enabled' : 'Not Configured'}
        </Badge>
      </div>

      {status.text && <Alert variant={status.type}>{status.text}</Alert>}

      {user?.twoFactorEnabled ? (
        <div className="p-3 rounded bg-success bg-opacity-10 border border-success border-opacity-25 d-flex align-items-center gap-2">
          <FaCheckCircle className="text-success fs-5" />
          <span>Your account is protected by Google Authenticator 2FA.</span>
        </div>
      ) : !setupData ? (
        <Button variant="primary" onClick={handleInitSetup} disabled={loading}>
          <FaQrcode className="me-2" />
          {loading ? 'Generating QR...' : 'Pair Google Authenticator'}
        </Button>
      ) : (
        <div className="row g-3 align-items-center">
          <div className="col-md-5 text-center">
            <img
              src={setupData.qrCodeUrl}
              alt="Google Authenticator QR Code"
              className="img-fluid rounded border p-2 bg-white"
              style={{ maxWidth: 200 }}
            />
            <div className="mt-2 small text-muted">
              Manual Key: <code>{setupData.manualKey}</code>
            </div>
          </div>
          <div className="col-md-7">
            <ol className="small text-muted ps-3 mb-3">
              <li>Open <strong>Google Authenticator</strong> on your phone.</li>
              <li>Tap <strong>+</strong> and choose <strong>Scan a QR code</strong>.</li>
              <li>Enter the 6-digit code shown in the app below.</li>
            </ol>
            <Form onSubmit={handleEnable} className="d-flex gap-2">
              <Form.Control
                type="text"
                maxLength={6}
                placeholder="Enter 6-digit TOTP"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
              />
              <Button type="submit" variant="success" disabled={loading}>
                Verify & Enable
              </Button>
            </Form>
          </div>
        </div>
      )}
    </div>
  );
}
