import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Container, Nav, Row, Col, Spinner } from 'react-bootstrap';
import Navbar from '../components/layout/Navbar';
import ProfileHeader from '../components/profile/ProfileHeader';
import PostCard from '../components/feed/PostCard';
import api from '../services/api';

export default function Profile() {
  const { nickname } = useParams();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [savedPosts, setSavedPosts] = useState([]);
  const [tab, setTab] = useState('posts');
  const [loading, setLoading] = useState(true);

  const loadProfile = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/users/profile/${nickname}`);
      setProfile(data.profile);
      const [pRes, sRes] = await Promise.all([
        api.get(`/posts?authorId=${data.profile._id}`),
        api.get('/posts?saved=true'),
      ]);
      setPosts(pRes.data.posts || []);
      setSavedPosts(sRes.data.posts || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile().catch(() => {});
  }, [nickname]);

  const displayed = tab === 'saved' ? savedPosts : tab === 'projects' ? posts.filter((p) => p.category === 'project') : posts;

  return (
    <div className="dkac-main-wrapper">
      <Navbar />
      <Container fluid="xl" className="py-4">
        {loading || !profile ? (
          <div className="text-center py-5"><Spinner animation="border" /></div>
        ) : (
          <>
            <ProfileHeader profile={profile} postsCount={posts.length} onRefresh={loadProfile} />

            <Nav variant="tabs" activeKey={tab} onSelect={(k) => setTab(k)} className="mb-3">
              <Nav.Item><Nav.Link eventKey="posts">Posts ({posts.length})</Nav.Link></Nav.Item>
              <Nav.Item><Nav.Link eventKey="projects">Projects & Showcases</Nav.Link></Nav.Item>
              <Nav.Item><Nav.Link eventKey="saved">Saved ({savedPosts.length})</Nav.Link></Nav.Item>
            </Nav>

            <Row className="g-3">
              {displayed.length === 0 ? (
                <Col xs={12}>
                  <div className="dkac-card text-center text-muted py-5">Nothing to display in this tab yet.</div>
                </Col>
              ) : (
                displayed.map((post) => (
                  <Col md={6} lg={4} key={post._id}>
                    <PostCard post={post} />
                  </Col>
                ))
              )}
            </Row>
          </>
        )}
      </Container>
    </div>
  );
}
