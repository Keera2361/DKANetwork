import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Container, Form, Col, Row, FloatingLabel, InputGroup } from 'react-bootstrap';
import { FaEye, FaEyeSlash, FaShieldAlt } from 'react-icons/fa';
import Message from '../components/Message';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { loginSuccess } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [requires2FA, setRequires2FA] = useState(false);
  const [tempToken, setTempToken] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      if (data.requires2FA) {
        setRequires2FA(true);
        setTempToken(data.tempToken);
      } else {
        loginSuccess(data.token, data.user);
        navigate('/');
      }
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Unable to sign in. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerify2FA = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setLoading(true);
    try {
      const { data } = await api.post(
        '/auth/2fa/verify-login',
        { token: totpCode },
        { headers: { Authorization: `Bearer ${tempToken}` } }
      );
      loginSuccess(data.token, data.user);
      navigate('/');
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Invalid 2FA code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center py-4">
      <Container>
        <Row className="align-items-center justify-content-center g-5">
          <Col md={5} className="text-center">
            <img
              src="/dkac-emblem.png"
              alt="DKAC Emblem"
              className="mb-3"
              style={{ width: 110, height: 110, borderRadius: '50%', border: '3px solid #10b981' }}
            />
            <h1 className="fw-bold mb-1">DKANetwork</h1>
            <p className="text-muted mb-2">Dr. Kalaignar Academic Network (DKAC)</p>
            <span className="dkac-verified-pill">
              <FaShieldAlt /> Verified Campus & Encrypted Collaboration
            </span>
          </Col>

          <Col md={6} lg={5}>
            <div className="dkac-card p-4">
              <h3 className="fw-bold mb-3">
                {requires2FA ? 'Google Authenticator 2FA' : 'Campus Sign In'}
              </h3>

              {errorMessage && (
                <Message variant="danger" onClose={() => setErrorMessage('')}>
                  {errorMessage}
                </Message>
              )}

              {!requires2FA ? (
                <Form onSubmit={handleSubmit}>
                  <FloatingLabel label="Institutional Email" className="mb-3">
                    <Form.Control
                      type="email"
                      placeholder="name@college.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </FloatingLabel>

                  <InputGroup className="mb-3">
                    <FloatingLabel label="Password">
                      <Form.Control
                        type={showPassword ? 'text' : 'password'}
                        placeholder="Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                      />
                    </FloatingLabel>
                    <Button variant="outline-secondary" onClick={() => setShowPassword(!showPassword)}>
                      {showPassword ? <FaEye /> : <FaEyeSlash />}
                    </Button>
                  </InputGroup>

                  <Button variant="primary" type="submit" size="lg" className="w-100 mb-3" disabled={loading}>
                    {loading ? 'Signing In...' : 'Sign In'}
                  </Button>
                </Form>
              ) : (
                <Form onSubmit={handleVerify2FA}>
                  <p className="text-muted small">
                    Enter the 6-digit verification code from your Google Authenticator app.
                  </p>
                  <FloatingLabel label="6-Digit TOTP Code" className="mb-3">
                    <Form.Control
                      type="text"
                      maxLength={6}
                      placeholder="123456"
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value)}
                      required
                    />
                  </FloatingLabel>
                  <Button variant="success" type="submit" size="lg" className="w-100 mb-3" disabled={loading}>
                    {loading ? 'Verifying...' : 'Verify & Continue'}
                  </Button>
                </Form>
              )}

              <div className="text-center small">
                New student or faculty?{' '}
                <Link to="/signup" className="fw-bold text-decoration-none">
                  Submit ID Verification
                </Link>
              </div>
            </div>
          </Col>
        </Row>
      </Container>
    </div>
  );
}
