import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Container, Row, Col, Button, Form, Modal, ListGroup, Badge } from 'react-bootstrap';
import { FaLock, FaPlus, FaUsers } from 'react-icons/fa';
import Navbar from '../components/layout/Navbar';
import ChatWindow from '../components/chat/ChatWindow';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function Messages() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [tab, setTab] = useState('all');
  const [showNewModal, setShowNewModal] = useState(false);
  const [peers, setPeers] = useState([]);
  const [selectedPeers, setSelectedPeers] = useState([]);
  const [groupName, setGroupName] = useState('');

  const loadConversations = async () => {
    const { data } = await api.get('/messages/conversations');
    const list = data.conversations || [];
    setConversations(list);
    const requestedId = searchParams.get('conv');
    if (requestedId) {
      const match = list.find((c) => c._id === requestedId);
      if (match) setActiveConv(match);
    } else if (!activeConv && list.length > 0) {
      setActiveConv(list[0]);
    }
  };

  useEffect(() => {
    loadConversations().catch(() => {});
  }, []);

  const openNewModal = async () => {
    const { data } = await api.get('/users/search');
    setPeers(data.users || []);
    setShowNewModal(true);
  };

  const handleStartDirect = async (peerId) => {
    const { data } = await api.post('/messages/conversations', { type: 'direct', participantId: peerId });
    setShowNewModal(false);
    setActiveConv(data.conversation);
    loadConversations();
  };

  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (selectedPeers.length === 0) return;
    const { data } = await api.post('/messages/conversations', {
      type: 'group',
      name: groupName,
      participantIds: selectedPeers,
    });
    setShowNewModal(false);
    setGroupName('');
    setSelectedPeers([]);
    setActiveConv(data.conversation);
    loadConversations();
  };

  const filtered = conversations.filter((c) => {
    if (tab === 'direct') return c.type === 'direct';
    if (tab === 'group') return c.type === 'group';
    return true;
  });

  return (
    <div className="dkac-main-wrapper">
      <Navbar />
      <Container fluid="xl" className="py-4">
        <Row className="g-3">
          <Col md={4}>
            <div className="dkac-card p-3" style={{ height: '72vh', overflowY: 'auto' }}>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="fw-bold mb-0"><FaLock className="me-2 text-success" /> Encrypted Chats</h5>
                <Button size="sm" variant="outline-primary" onClick={openNewModal}>
                  <FaPlus className="me-1" /> New Chat / Group
                </Button>
              </div>

              <div className="d-flex gap-1 mb-3">
                {[
                  { k: 'all', l: 'All' },
                  { k: 'direct', l: 'Direct Peers' },
                  { k: 'group', l: 'Study Groups' },
                ].map((t) => (
                  <Button
                    key={t.k}
                    size="sm"
                    variant={tab === t.k ? 'success' : 'outline-secondary'}
                    className="rounded-pill"
                    onClick={() => setTab(t.k)}
                  >
                    {t.l}
                  </Button>
                ))}
              </div>

              <ListGroup variant="flush">
                {filtered.map((c) => {
                  const other = c.type === 'direct' ? c.participants?.find((p) => p._id !== user?._id) : null;
                  const title = c.type === 'direct' ? `@${other?.nickname}` : c.name;
                  return (
                    <ListGroup.Item
                      key={c._id}
                      action
                      active={activeConv?._id === c._id}
                      onClick={() => setActiveConv(c)}
                      className="rounded mb-1 border"
                    >
                      <div className="d-flex justify-content-between align-items-center">
                        <strong className="small">{title}</strong>
                        {c.type === 'group' && <Badge bg="info"><FaUsers /></Badge>}
                      </div>
                      <div className="small text-truncate opacity-75">{c.lastMessagePreview}</div>
                    </ListGroup.Item>
                  );
                })}
              </ListGroup>
            </div>
          </Col>

          <Col md={8}>
            <ChatWindow conversation={activeConv} />
          </Col>
        </Row>

        <Modal show={showNewModal} onHide={() => setShowNewModal(false)}>
          <Modal.Header closeButton><Modal.Title>New Encrypted Chat or Study Group</Modal.Title></Modal.Header>
          <Modal.Body>
            <Form onSubmit={handleCreateGroup} className="mb-3 pb-3 border-bottom">
              <Form.Label className="fw-bold small">Create Study Group</Form.Label>
              <Form.Control
                size="sm"
                placeholder="Group Name (e.g., CSE-Sec B Project Team Alpha)"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                className="mb-2"
                required
              />
              <Button type="submit" size="sm" variant="success" disabled={selectedPeers.length === 0}>
                Create Group ({selectedPeers.length} selected)
              </Button>
            </Form>

            <div className="small fw-bold mb-2">Verified Campus Peers</div>
            <ListGroup style={{ maxHeight: 260, overflowY: 'auto' }}>
              {peers.map((p) => (
                <ListGroup.Item key={p._id} className="d-flex justify-content-between align-items-center">
                  <div className="d-flex align-items-center gap-2">
                    <Form.Check
                      type="checkbox"
                      checked={selectedPeers.includes(p._id)}
                      onChange={(e) =>
                        setSelectedPeers((prev) =>
                          e.target.checked ? [...prev, p._id] : prev.filter((id) => id !== p._id)
                        )
                      }
                    />
                    <div className="small">
                      <strong>@{p.nickname}</strong> • {p.fullName}
                      <div className="text-muted">{p.department}</div>
                    </div>
                  </div>
                  <Button size="sm" variant="outline-primary" onClick={() => handleStartDirect(p._id)}>
                    DM
                  </Button>
                </ListGroup.Item>
              ))}
            </ListGroup>
          </Modal.Body>
        </Modal>
      </Container>
    </div>
  );
}
