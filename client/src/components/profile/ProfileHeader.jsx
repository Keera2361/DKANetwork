import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Row, Col, Badge, Button } from 'react-bootstrap';
import { FaCheckCircle, FaLock, FaCog, FaUniversity, FaGraduationCap, FaCalendarAlt } from 'react-icons/fa';
import FollowButton from './FollowButton';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function ProfileHeader({ profile, postsCount, onRefresh }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isOwner = user?._id === profile._id;
  const isFollowing = profile.followers?.some((f) => (f._id || f) === user?._id);

  const handleStartEncryptedChat = async () => {
    const { data } = await api.post('/messages/conversations', {
      type: 'direct',
      participantId: profile._id,
    });
    navigate(`/messages?conv=${data.conversation._id}`);
  };

  return (
    <div className="dkac-card mb-4">
      <div className="small text-muted mb-3 p-2 rounded border bg-light bg-opacity-50">
        <FaLock className="me-1 text-success" />
        <strong>Public Profile View</strong> — Verified academic identifiers only. Sensitive credentials, Student ID
        Card, 2FA keys, and phone number remain strictly private.
      </div>

      <Row className="align-items-center g-4">
        <Col md={3} className="text-center">
          <div className="position-relative d-inline-block">
            <img
              src={profile.avatarUrl || '/dkac-emblem.png'}
              alt={profile.nickname}
              style={{
                width: 132,
                height: 132,
                borderRadius: '50%',
                objectFit: 'cover',
                border: '4px solid #10b981',
              }}
            />
            <span className="dkac-verified-pill mt-2">
              <FaCheckCircle /> VERIFIED CAMPUS MEMBER
            </span>
          </div>
        </Col>

        <Col md={6}>
          <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
            <h3 className="fw-bold mb-0">@{profile.nickname}</h3>
            <Badge bg="light" text="dark" className="border">
              Reg No: {profile.registerNumber}
            </Badge>
          </div>
          <div className="fw-semibold fs-5 mb-2">{profile.fullName}</div>
          <div className="small text-muted d-flex flex-wrap gap-3 mb-2">
            <span><FaUniversity className="me-1" /> {profile.collegeName}</span>
            <span><FaGraduationCap className="me-1" /> {profile.department}</span>
            <span><FaCalendarAlt className="me-1" /> Batch of {profile.batch}</span>
          </div>
          <div className="mb-3">
            <Badge bg="success" className="bg-opacity-10 text-success border border-success border-opacity-25 px-2 py-1">
              Admin Approved • Verified {profile.role === 'faculty' ? 'Faculty' : 'Student'}
            </Badge>
          </div>

          <div className="d-flex gap-4 mb-2">
            <div><strong>{postsCount}</strong> <span className="text-muted small">Posts</span></div>
            <div><strong>{profile.followersCount}</strong> <span className="text-muted small">Followers</span></div>
            <div><strong>{profile.followingCount}</strong> <span className="text-muted small">Following</span></div>
          </div>

          {profile.bio && <p className="mb-0 small">{profile.bio}</p>}
        </Col>

        <Col md={3} className="d-flex flex-column gap-2">
          {!isOwner && (
            <>
              <FollowButton targetUserId={profile._id} initialFollowing={isFollowing} onToggled={onRefresh} />
              <Button variant="outline-primary" size="sm" onClick={handleStartEncryptedChat}>
                <FaLock className="me-1" /> Message (Encrypted)
              </Button>
            </>
          )}
          {isOwner && (
            <Button as={Link} to="/settings" variant="outline-secondary" size="sm">
              <FaCog className="me-1" /> Account Settings (2FA & ID Card)
            </Button>
          )}
        </Col>
      </Row>
    </div>
  );
}
