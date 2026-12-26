import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button, Container, Form, Col, Row, FloatingLabel, InputGroup } from 'react-bootstrap';
import { FaEye, FaEyeSlash, FaIdCard } from 'react-icons/fa';
import Message from '../components/Message';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

const departments = {
  Undergraduate: [
    'B.Sc. Mathematics',
    'B.Sc. Physics',
    'B.Sc. Chemistry',
    'B.Sc. Computer Science',
    'BCA – Computer Applications',
    'B.Sc. Botany',
    'B.Sc. Zoology',
    'B.Sc. Electronics',
    'B.Sc. Nutrition & Dietetics',
    'B.A. Tamil',
    'B.A. English',
    'B.A. History',
    'B.Com. (English Medium)',
    'B.Com. (Tamil Medium)',
    'B.Com. (Computer Applications)',
    'BBA',
  ],
  Postgraduate: [
    'M.Sc. Mathematics',
    'M.Sc. Physics',
    'M.Sc. Computer Science',
    'M.Sc. Electronics',
    'M.A. Tamil',
    'M.A. English',
    'M.Com.',
  ],
  Doctoral: [
    'Ph.D. Tamil',
    'Ph.D. Electronics',
    'Ph.D. Computer Science',
    'Ph.D. Mathematics',
    'Ph.D. Commerce',
    'Ph.D. Physics',
  ],
};

export default function Signup() {
  const { loginSuccess } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    nickname: '',
    email: '',
    collegeName: 'Dr. Kalaignar Government Arts College, Kulithalai',
    department: '',
    registerNumber: '',
    batch: '2026',
    phoneNumber: '',
    role: 'student',
    password: '',
    confirmPassword: '',
  });
  const [idCardFile, setIdCardFile] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (form.password !== form.confirmPassword) {
      return setErrorMessage('Passwords do not match.');
    }
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/.test(form.password)) {
      return setErrorMessage('Password must be 8+ chars with uppercase, lowercase, number, and symbol.');
    }
    if (!idCardFile) {
      return setErrorMessage('Uploading a photo of your physical Student/Faculty ID Card is mandatory.');
    }

    setLoading(true);
    try {
      const payload = new FormData();
      Object.entries(form).forEach(([k, v]) => {
        if (k !== 'confirmPassword') payload.append(k, v);
      });
      payload.append('idCard', idCardFile);

      const { data } = await api.post('/auth/signup', payload, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      loginSuccess(data.token, data.user);
      navigate('/');
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-vh-100 d-flex align-items-center justify-content-center py-4">
      <Container>
        <Row className="align-items-center justify-content-center g-4">
          <Col lg={4} className="text-center">
            <img
              src="/dkac-emblem.png"
              alt="DKAC Emblem"
              className="mb-3"
              style={{ width: 96, height: 96, borderRadius: '50%', border: '3px solid #10b981' }}
            />
            <h2 className="fw-bold">Join DKANetwork</h2>
            <p className="text-muted small">
              Public profiles display only your verified academic identifiers and <strong>@nickname</strong>. Your
              phone number, Student ID card, and 2FA keys remain strictly private.
            </p>
          </Col>

          <Col lg={7}>
            <div className="dkac-card p-4">
              <h4 className="fw-bold mb-3">Institutional Identity Registration</h4>
              {errorMessage && (
                <Message variant="danger" onClose={() => setErrorMessage('')}>
                  {errorMessage}
                </Message>
              )}

              <Form onSubmit={handleSubmit}>
                <Row className="g-2">
                  <Col md={6}>
                    <FloatingLabel label="Full Name" className="mb-2">
                      <Form.Control name="fullName" value={form.fullName} onChange={handleChange} required />
                    </FloatingLabel>
                  </Col>
                  <Col md={6}>
                    <FloatingLabel label="Public Nickname (e.g. kavin_cse)" className="mb-2">
                      <Form.Control name="nickname" value={form.nickname} onChange={handleChange} required />
                    </FloatingLabel>
                  </Col>
                  <Col md={6}>
                    <FloatingLabel label="Institutional Email" className="mb-2">
                      <Form.Control type="email" name="email" value={form.email} onChange={handleChange} required />
                    </FloatingLabel>
                  </Col>
                  <Col md={6}>
                    <FloatingLabel label="Private Phone Number" className="mb-2">
                      <Form.Control name="phoneNumber" value={form.phoneNumber} onChange={handleChange} required />
                    </FloatingLabel>
                  </Col>
                  <Col md={12}>
                    <FloatingLabel label="College Name" className="mb-2">
                      <Form.Control name="collegeName" value={form.collegeName} onChange={handleChange} disabled />
                    </FloatingLabel>
                  </Col>
                  <Col md={6}>
                    <FloatingLabel label="Department / Programme" className="mb-2">
                      <Form.Select name="department" value={form.department} onChange={handleChange} required>
                        <option value="" disabled>Select your department</option>
                        {Object.entries(departments).map(([level, programmes]) => (
                          <optgroup key={level} label={level}>
                            {programmes.map((programme) => (
                              <option key={programme} value={programme}>{programme}</option>
                            ))}
                          </optgroup>
                        ))}
                      </Form.Select>
                    </FloatingLabel>
                  </Col>
                  <Col md={3}>
                    <FloatingLabel label="Register No." className="mb-2">
                      <Form.Control name="registerNumber" value={form.registerNumber} onChange={handleChange} required />
                    </FloatingLabel>
                  </Col>
                  <Col md={3}>
                    <FloatingLabel label="Role" className="mb-2">
                      <Form.Select name="role" value={form.role} onChange={handleChange}>
                        <option value="student">Student</option>
                        <option value="faculty">Faculty</option>
                      </Form.Select>
                    </FloatingLabel>
                  </Col>
                </Row>

                <Form.Group className="mb-3 mt-1">
                  <Form.Label className="fw-semibold small">
                    <FaIdCard className="me-1 text-primary" /> Physical Student / Faculty ID Card Photo (Required)
                  </Form.Label>
                  <Form.Control
                    type="file"
                    accept="image/*"
                    onChange={(e) => setIdCardFile(e.target.files[0])}
                    required
                  />
                </Form.Group>

                <Row className="g-2 mb-3">
                  <Col md={6}>
                    <InputGroup>
                      <FloatingLabel label="Password">
                        <Form.Control
                          type={showPassword ? 'text' : 'password'}
                          name="password"
                          value={form.password}
                          onChange={handleChange}
                          required
                        />
                      </FloatingLabel>
                      <Button variant="outline-secondary" onClick={() => setShowPassword(!showPassword)}>
                        {showPassword ? <FaEye /> : <FaEyeSlash />}
                      </Button>
                    </InputGroup>
                  </Col>
                  <Col md={6}>
                    <FloatingLabel label="Confirm Password">
                      <Form.Control
                        type={showPassword ? 'text' : 'password'}
                        name="confirmPassword"
                        value={form.confirmPassword}
                        onChange={handleChange}
                        required
                      />
                    </FloatingLabel>
                  </Col>
                </Row>

                <Button variant="primary" type="submit" size="lg" className="w-100 mb-2" disabled={loading}>
                  {loading ? 'Submitting for Admin Review...' : 'Submit Registration & ID Card'}
                </Button>
              </Form>

              <div className="text-center small mt-2">
                Already verified?{' '}
                <Link to="/login" className="fw-bold text-decoration-none">
                  Sign In
                </Link>
              </div>
            </div>
          </Col>
        </Row>
      </Container>
    </div>
  );
}
