import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Container, Row, Col, Form, Button, Badge } from 'react-bootstrap';
import { FaImage, FaCode, FaTag, FaCheckCircle, FaBullhorn, FaClipboardList, FaLock, FaUsers, FaShieldAlt } from 'react-icons/fa';
import Navbar from '../components/layout/Navbar';
import PostCard from '../components/feed/PostCard';
import FollowButton from '../components/profile/FollowButton';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function HomeFeed() {
  const { user } = useAuth();
  const [posts, setPosts] = useState([]);
  const [notices, setNotices] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [suggested, setSuggested] = useState([]);
  const [filter, setFilter] = useState('all');

  const [content, setContent] = useState('');
  const [codeSnippet, setCodeSnippet] = useState('');
  const [showCodeBox, setShowCodeBox] = useState(false);
  const [category, setCategory] = useState('general');
  const [mediaFile, setMediaFile] = useState(null);
  const [posting, setPosting] = useState(false);

  const loadFeed = async (activeFilter = filter) => {
    const { data } = await api.get(`/posts?filter=${activeFilter}`);
    setPosts(data.posts || []);
  };

  useEffect(() => {
    loadFeed(filter).catch(() => {});
  }, [filter]);

  useEffect(() => {
    Promise.all([
      api.get('/announcements'),
      api.get('/assignments'),
      api.get('/users/suggested'),
    ])
      .then(([nRes, aRes, sRes]) => {
        setNotices((nRes.data.announcements || []).slice(0, 3));
        setAssignments((aRes.data.assignments || []).slice(0, 2));
        setSuggested(sRes.data.users || []);
      })
      .catch(() => {});
  }, []);

  const handleCreatePost = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setPosting(true);
    try {
      const formData = new FormData();
      formData.append('content', content);
      formData.append('codeSnippet', codeSnippet);
      formData.append('category', category);
      formData.append('departmentTag', user.department);
      if (mediaFile) formData.append('media', mediaFile);

      await api.post('/posts', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      setContent('');
      setCodeSnippet('');
      setShowCodeBox(false);
      setMediaFile(null);
      loadFeed(filter);
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="dkac-main-wrapper">
      <Navbar />
      <Container fluid="xl" className="py-4">
        <Row className="g-4">
          {/* Left Sidebar */}
          <Col lg={3} className="d-none d-lg-block">
            <div className="dkac-card text-center mb-3">
              <img
                src={user?.avatarUrl || '/dkac-emblem.png'}
                alt={user?.nickname}
                className="mb-2"
                style={{ width: 76, height: 76, borderRadius: '50%', objectFit: 'cover', border: '3px solid #10b981' }}
              />
              <h6 className="fw-bold mb-0">{user?.fullName}</h6>
              <div className="small text-muted mb-2">@{user?.nickname}</div>
              <span className="dkac-verified-pill mb-2">
                <FaCheckCircle /> VERIFIED {user?.role?.toUpperCase()} ID
              </span>
              <div className="small text-muted mb-3">
                <div>{user?.department}</div>
                <div>{user?.collegeName}</div>
                <div>Reg No: {user?.registerNumber}</div>
              </div>
              <div className="d-flex justify-content-around border-top pt-2 small">
                <div><strong>{user?.followersCount || 0}</strong><div className="text-muted">Followers</div></div>
                <div><strong>{user?.followingCount || 0}</strong><div className="text-muted">Following</div></div>
              </div>
            </div>

            <div className="dkac-card p-2">
              <div className="list-group list-group-flush small">
                <Link to="/notices" className="list-group-item list-group-item-action border-0">
                  <FaBullhorn className="me-2 text-primary" /> Department Notices
                </Link>
                <Link to="/assignments" className="list-group-item list-group-item-action border-0">
                  <FaClipboardList className="me-2 text-primary" /> Assignments & Projects
                </Link>
                <Link to="/messages" className="list-group-item list-group-item-action border-0">
                  <FaLock className="me-2 text-success" /> Direct Messages (Encrypted)
                </Link>
                <Link to={`/profile/${user?.nickname}`} className="list-group-item list-group-item-action border-0">
                  <FaUsers className="me-2 text-primary" /> Followers & Profile
                </Link>
                <Link to="/settings" className="list-group-item list-group-item-action border-0">
                  <FaShieldAlt className="me-2 text-success" /> Account Security (2FA)
                </Link>
              </div>
            </div>
          </Col>

          {/* Center Feed */}
          <Col lg={6}>
            <div className="dkac-card mb-3">
              <h6 className="fw-bold mb-2">Create Post</h6>
              <Form onSubmit={handleCreatePost}>
                <Form.Control
                  as="textarea"
                  rows={2}
                  placeholder={`Share an academic update, project, or doubt, ${user?.fullName?.split(' ')[0]}...`}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="mb-2"
                />
                {showCodeBox && (
                  <Form.Control
                    as="textarea"
                    rows={3}
                    placeholder="Paste code snippet..."
                    value={codeSnippet}
                    onChange={(e) => setCodeSnippet(e.target.value)}
                    className="mb-2 font-monospace small"
                  />
                )}
                <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
                  <div className="d-flex gap-2 align-items-center">
                    <label className="btn btn-outline-secondary btn-sm mb-0">
                      <FaImage className="me-1" /> Photo
                      <input type="file" hidden accept="image/*" onChange={(e) => setMediaFile(e.target.files[0])} />
                    </label>
                    <Button
                      type="button"
                      variant={showCodeBox ? 'secondary' : 'outline-secondary'}
                      size="sm"
                      onClick={() => setShowCodeBox(!showCodeBox)}
                    >
                      <FaCode className="me-1" /> Code
                    </Button>
                    <Form.Select size="sm" value={category} onChange={(e) => setCategory(e.target.value)} style={{ width: 'auto' }}>
                      <option value="general">General</option>
                      <option value="department">My Department</option>
                      <option value="inter-college">Inter-College</option>
                      <option value="project">Project Showcase</option>
                    </Form.Select>
                  </div>
                  <Button type="submit" variant="primary" size="sm" disabled={posting}>
                    {posting ? 'Posting...' : 'Post'}
                  </Button>
                </div>
                {mediaFile && <small className="text-success d-block mt-1">Attached: {mediaFile.name}</small>}
              </Form>
            </div>

            {/* Filter Pills */}
            <div className="d-flex gap-2 flex-wrap mb-3">
              {[
                { key: 'all', label: 'All Posts' },
                { key: 'department', label: `My Department` },
                { key: 'inter-college', label: 'Inter-College' },
                { key: 'project', label: 'Project Showcases' },
              ].map((pill) => (
                <Button
                  key={pill.key}
                  size="sm"
                  variant={filter === pill.key ? 'primary' : 'outline-secondary'}
                  className="rounded-pill px-3"
                  onClick={() => setFilter(pill.key)}
                >
                  {pill.label}
                </Button>
              ))}
            </div>

            {posts.length === 0 ? (
              <div className="dkac-card text-center text-muted py-5">
                No posts yet in this feed. Share the first academic update!
              </div>
            ) : (
              posts.map((post) => <PostCard key={post._id} post={post} />)
            )}
          </Col>

          {/* Right Sidebar */}
          <Col lg={3}>
            <div className="dkac-card mb-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h6 className="fw-bold mb-0">DEPARTMENT NOTICES</h6>
                <Link to="/notices" className="small text-decoration-none">View all</Link>
              </div>
              {notices.length === 0 ? (
                <small className="text-muted">No active circulars.</small>
              ) : (
                notices.map((n) => (
                  <div key={n._id} className="mb-2 pb-2 border-bottom small">
                    <div className="fw-semibold">
                      {n.title}{' '}
                      {n.isUrgent && <Badge bg="danger">Urgent</Badge>}
                    </div>
                    <div className="text-muted">Posted by {n.author?.fullName}</div>
                  </div>
                ))
              )}
            </div>

            <div className="dkac-card mb-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <h6 className="fw-bold mb-0">ASSIGNMENTS & PROJECTS</h6>
                <Link to="/assignments" className="small text-decoration-none">Open</Link>
              </div>
              {assignments.length === 0 ? (
                <small className="text-muted">No pending deliverables.</small>
              ) : (
                assignments.map((a) => (
                  <div key={a._id} className="mb-2 pb-2 border-bottom small">
                    <div className="fw-semibold">{a.title}</div>
                    <div className="text-muted">Due: {new Date(a.dueDate).toLocaleDateString()}</div>
                  </div>
                ))
              )}
            </div>

            <div className="dkac-card">
              <h6 className="fw-bold mb-2">SUGGESTED PEERS TO FOLLOW</h6>
              {suggested.length === 0 ? (
                <small className="text-muted">No new peer suggestions.</small>
              ) : (
                suggested.map((peer) => (
                  <div key={peer._id} className="d-flex justify-content-between align-items-center mb-2 small">
                    <Link to={`/profile/${peer.nickname}`} className="text-decoration-none text-reset">
                      <div className="fw-semibold">@{peer.nickname}</div>
                      <div className="text-muted">{peer.department}</div>
                    </Link>
                    <FollowButton targetUserId={peer._id} initialFollowing={false} />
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
