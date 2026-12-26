import React, { useEffect, useState } from 'react';
import { Container, Button, Modal, Form } from 'react-bootstrap';
import { FaClipboardList, FaPlus } from 'react-icons/fa';
import Navbar from '../components/layout/Navbar';
import AssignmentCard from '../components/academics/AssignmentCard';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

export default function Assignments() {
  const { user } = useAuth();
  const [assignments, setAssignments] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    department: user?.department || '',
    courseCode: '',
    dueDate: '',
  });

  const loadAssignments = async () => {
    const { data } = await api.get('/assignments');
    setAssignments(data.assignments || []);
  };

  useEffect(() => {
    loadAssignments().catch(() => {});
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    await api.post('/assignments', form);
    setShowModal(false);
    setForm({ ...form, title: '', description: '', courseCode: '', dueDate: '' });
    loadAssignments();
  };

  const canCreate = user?.role === 'faculty' || user?.role === 'admin';

  return (
    <div className="dkac-main-wrapper">
      <Navbar />
      <Container fluid="xl" className="py-4">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h3 className="fw-bold mb-1">
              <FaClipboardList className="me-2 text-primary" /> Assignments & Projects Portal
            </h3>
            <small className="text-muted">Upload project deliverables and view structured faculty feedback.</small>
          </div>
          {canCreate && (
            <Button variant="primary" size="sm" onClick={() => setShowModal(true)}>
              <FaPlus className="me-1" /> New Assignment
            </Button>
          )}
        </div>

        {assignments.length === 0 ? (
          <div className="dkac-card text-center text-muted py-5">No active assignments or project milestones.</div>
        ) : (
          assignments.map((a) => <AssignmentCard key={a._id} assignment={a} onUpdated={loadAssignments} />)
        )}

        <Modal show={showModal} onHide={() => setShowModal(false)}>
          <Modal.Header closeButton><Modal.Title>Create Assignment / Project Milestone</Modal.Title></Modal.Header>
          <Form onSubmit={handleCreate}>
            <Modal.Body>
              <Form.Group className="mb-2">
                <Form.Label>Title</Form.Label>
                <Form.Control value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
              </Form.Group>
              <Form.Group className="mb-2">
                <Form.Label>Course Code (optional)</Form.Label>
                <Form.Control value={form.courseCode} onChange={(e) => setForm({ ...form, courseCode: e.target.value })} />
              </Form.Group>
              <Form.Group className="mb-2">
                <Form.Label>Department</Form.Label>
                <Form.Control value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} required />
              </Form.Group>
              <Form.Group className="mb-2">
                <Form.Label>Due Date</Form.Label>
                <Form.Control type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required />
              </Form.Group>
              <Form.Group className="mb-2">
                <Form.Label>Instructions</Form.Label>
                <Form.Control as="textarea" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required />
              </Form.Group>
            </Modal.Body>
            <Modal.Footer>
              <Button variant="secondary" onClick={() => setShowModal(false)}>Cancel</Button>
              <Button type="submit" variant="primary">Publish Assignment</Button>
            </Modal.Footer>
          </Form>
        </Modal>
      </Container>
    </div>
  );
}
