import React, { useState } from 'react';
import { Container, Row, Col, ListGroup, Form, Button, Alert, Badge } from 'react-bootstrap';
import { FaUser, FaIdCard, FaShieldAlt, FaPalette, FaLock } from 'react-icons/fa';
import Navbar from '../components/layout/Navbar';
import QRCode2FA from '../components/auth/QRCode2FA';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import api from '../services/api';

export default function AccountSettings() {
  const { user, setUser } = useAuth();
  const { theme, setTheme, DEFAULT_THEME } = useTheme();
  const [section, setSection] = useState('profile');
  const [bio, setBio] = useState(user?.bio || '');
  const [phoneNumber, setPhoneNumber] = useState(user?.phoneNumber || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [msg, setMsg] = useState('');

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('bio', bio);
    formData.append('phoneNumber', phoneNumber);
    if (avatarFile) formData.append('avatar', avatarFile);

    const { data } = await api.patch('/users/settings', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    setUser(data.user);
    setMsg('Private account & profile settings updated.');
  };

  const handleSaveTheme = async () => {
    const { data } = await api.patch('/users/settings', { themePreferences: theme });
    setUser(data.user);
    setMsg('Appearance & theme preferences saved.');
  };

  return (
    <div className="dkac-main-wrapper">
      <Navbar />
      <Container fluid="xl" className="py-4">
        <h3 className="fw-bold mb-1">Account Settings</h3>
        <p className="text-muted small mb-4">
          <FaLock className="me-1 text-success" /> Private Owner Dashboard — Phone number, Student ID Card, and 2FA
          keys are never visible on your public campus profile.
        </p>

        {msg && <Alert variant="success" dismissible onClose={() => setMsg('')}>{msg}</Alert>}

        <Row className="g-4">
          <Col md={3}>
            <div className="dkac-card p-2">
              <ListGroup variant="flush" className="small">
                <ListGroup.Item action active={section === 'profile'} onClick={() => setSection('profile')} className="border-0 rounded mb-1">
                  <FaUser className="me-2" /> Personal Profile & Bio
                </ListGroup.Item>
                <ListGroup.Item action active={section === 'id'} onClick={() => setSection('id')} className="border-0 rounded mb-1">
                  <FaIdCard className="me-2" /> Institutional ID & Verification
                </ListGroup.Item>
                <ListGroup.Item action active={section === '2fa'} onClick={() => setSection('2fa')} className="border-0 rounded mb-1">
                  <FaShieldAlt className="me-2" /> Security & 2FA
                </ListGroup.Item>
                <ListGroup.Item action active={section === 'theme'} onClick={() => setSection('theme')} className="border-0 rounded mb-1">
                  <FaPalette className="me-2" /> Appearance & Theme
                </ListGroup.Item>
              </ListGroup>
            </div>
          </Col>

          <Col md={9}>
            {section === 'profile' && (
              <div className="dkac-card">
                <h5 className="fw-bold mb-3">Personal Profile & Private Contact</h5>
                <Form onSubmit={handleSaveProfile}>
                  <Form.Group className="mb-3">
                    <Form.Label>Profile Photo</Form.Label>
                    <Form.Control type="file" accept="image/*" onChange={(e) => setAvatarFile(e.target.files[0])} />
                  </Form.Group>
                  <Form.Group className="mb-3">
                    <Form.Label>Public Bio</Form.Label>
                    <Form.Control as="textarea" rows={3} value={bio} onChange={(e) => setBio(e.target.value)} />
                  </Form.Group>
                  <Form.Group className="mb-3">
                    <Form.Label>Private Phone Number (Hidden from peers)</Form.Label>
                    <Form.Control value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} />
                  </Form.Group>
                  <Button type="submit" variant="primary">Save Profile Changes</Button>
                </Form>
              </div>
            )}

            {section === 'id' && (
              <div className="dkac-card">
                <div className="d-flex justify-content-between align-items-center mb-3">
                  <h5 className="fw-bold mb-0">Verified Institutional ID Card</h5>
                  <Badge bg={user?.verificationStatus === 'approved' ? 'success' : 'warning'} text={user?.verificationStatus === 'approved' ? 'light' : 'dark'}>
                    {user?.verificationStatus?.toUpperCase()}
                  </Badge>
                </div>
                <div className="small text-muted mb-3">
                  <div><strong>College:</strong> {user?.collegeName}</div>
                  <div><strong>Department:</strong> {user?.department}</div>
                  <div><strong>Register Number:</strong> {user?.registerNumber}</div>
                </div>
                {user?.idCardUrl && (
                  <img
                    src={user.idCardUrl}
                    alt="Uploaded Student ID"
                    className="img-fluid rounded border"
                    style={{ maxHeight: 280 }}
                  />
                )}
              </div>
            )}

            {section === '2fa' && <QRCode2FA />}

            {section === 'theme' && (
              <div className="dkac-card">
                <h5 className="fw-bold mb-1">Appearance & Theme Settings</h5>
                <p className="text-muted small mb-4">Customize the visual appearance, color palette, and display density of your DKAC campus workspace.</p>

                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold small">Color Mode</Form.Label>
                  <div className="d-flex gap-2">
                    {['light', 'dark', 'system'].map((m) => (
                      <Button
                        key={m}
                        size="sm"
                        variant={theme.mode === m ? 'primary' : 'outline-secondary'}
                        onClick={() => setTheme({ ...theme, mode: m })}
                      >
                        {m.charAt(0).toUpperCase() + m.slice(1)} Mode
                      </Button>
                    ))}
                  </div>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold small">Campus Accent Palette</Form.Label>
                  <div className="d-flex flex-wrap gap-2">
                    {[
                      { k: 'navy-emerald', l: 'DKAC Signature Navy & Emerald' },
                      { k: 'slate-blue', l: 'Academic Slate & Blue' },
                      { k: 'high-contrast', l: 'High Contrast Monochromatic' },
                      { k: 'forest-green', l: 'Forest Campus Green' },
                    ].map((a) => (
                      <Button
                        key={a.k}
                        size="sm"
                        variant={theme.accent === a.k ? 'success' : 'outline-secondary'}
                        onClick={() => setTheme({ ...theme, accent: a.k })}
                      >
                        {a.l}
                      </Button>
                    ))}
                  </div>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label className="fw-semibold small">Chat Background & Layout Density</Form.Label>
                  <div className="d-flex flex-wrap gap-2">
                    <Form.Select
                      size="sm"
                      style={{ maxWidth: 220 }}
                      value={theme.chatWallpaper}
                      onChange={(e) => setTheme({ ...theme, chatWallpaper: e.target.value })}
                    >
                      <option value="solid">Chat Wallpaper: Clean Solid</option>
                      <option value="grid">Subtle Academic Grid</option>
                      <option value="dots">Minimal Dots</option>
                    </Form.Select>
                    <Form.Select
                      size="sm"
                      style={{ maxWidth: 220 }}
                      value={theme.density}
                      onChange={(e) => setTheme({ ...theme, density: e.target.value })}
                    >
                      <option value="compact">Compact Density</option>
                      <option value="comfortable">Comfortable (Recommended)</option>
                      <option value="spacious">Spacious</option>
                    </Form.Select>
                  </div>
                </Form.Group>

                <Form.Group className="mb-4">
                  <Form.Label className="fw-semibold small">Font Size</Form.Label>
                  <div className="d-flex gap-2">
                    {[14, 16, 18, 20].map((sz) => (
                      <Button
                        key={sz}
                        size="sm"
                        variant={theme.fontSize === sz ? 'primary' : 'outline-secondary'}
                        onClick={() => setTheme({ ...theme, fontSize: sz })}
                      >
                        {sz}px
                      </Button>
                    ))}
                  </div>
                </Form.Group>

                <div className="d-flex justify-content-end gap-2">
                  <Button variant="outline-secondary" onClick={() => setTheme(DEFAULT_THEME)}>
                    Reset to Default
                  </Button>
                  <Button variant="success" onClick={handleSaveTheme}>
                    Save Changes
                  </Button>
                </div>
              </div>
            )}
          </Col>
        </Row>
      </Container>
    </div>
  );
}
