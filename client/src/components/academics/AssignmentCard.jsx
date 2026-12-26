import React, { useState } from 'react';
import { Badge, Button, Form } from 'react-bootstrap';
import { FaUpload, FaCheckCircle, FaFileAlt } from 'react-icons/fa';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';

export default function AssignmentCard({ assignment, onUpdated }) {
  const { user } = useAuth();
  const [file, setFile] = useState(null);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [reviewForm, setReviewForm] = useState({});

  const mySubmission = assignment.submissions?.find(
    (s) => (s.student?._id || s.student) === user?._id
  );

  const handleSubmitDeliverable = async (e) => {
    e.preventDefault();
    if (!file) return;
    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('deliverable', file);
      formData.append('notes', notes);
      await api.post(`/assignments/${assignment._id}/submit`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setFile(null);
      setNotes('');
      onUpdated();
    } finally {
      setSubmitting(false);
    }
  };

  const handleReview = async (submissionId) => {
    const r = reviewForm[submissionId] || {};
    await api.patch(`/assignments/${assignment._id}/submissions/${submissionId}/review`, {
      grade: r.grade || 'A',
      feedback: r.feedback || '',
    });
    onUpdated();
  };

  const isFacultyOrAdmin = user?.role === 'faculty' || user?.role === 'admin';

  return (
    <div className="dkac-card mb-3">
      <div className="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
        <div>
          <h5 className="fw-bold mb-1">{assignment.title}</h5>
          <div className="small text-muted">
            {assignment.department} {assignment.courseCode && `• ${assignment.courseCode}`} • Created by{' '}
            <strong>{assignment.createdBy?.fullName}</strong>
          </div>
        </div>
        <Badge bg="warning" text="dark">
          Due: {new Date(assignment.dueDate).toLocaleDateString()}
        </Badge>
      </div>

      <p className="small mb-3">{assignment.description}</p>

      {user?.role === 'student' && (
        <div className="border-top pt-3">
          {mySubmission && (
            <div className="p-2 rounded bg-success bg-opacity-10 border border-success border-opacity-25 mb-3 small">
              <div className="fw-bold text-success">
                <FaCheckCircle className="me-1" /> Submitted: {mySubmission.fileName}
              </div>
              {mySubmission.grade && (
                <div className="mt-1">
                  <strong>Grade:</strong> {mySubmission.grade} — <strong>Feedback:</strong> {mySubmission.feedback}
                </div>
              )}
            </div>
          )}

          <Form onSubmit={handleSubmitDeliverable} className="d-flex flex-wrap gap-2 align-items-center">
            <Form.Control
              type="file"
              size="sm"
              style={{ maxWidth: 260 }}
              onChange={(e) => setFile(e.target.files[0])}
              required
            />
            <Form.Control
              size="sm"
              placeholder="Submission notes (optional)"
              style={{ maxWidth: 240 }}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
            <Button type="submit" size="sm" variant="primary" disabled={submitting}>
              <FaUpload className="me-1" /> {submitting ? 'Uploading...' : mySubmission ? 'Resubmit' : 'Submit Deliverable'}
            </Button>
          </Form>
        </div>
      )}

      {isFacultyOrAdmin && (
        <div className="border-top pt-3">
          <h6 className="fw-bold small mb-2">Student Submissions ({assignment.submissions?.length || 0})</h6>
          {(!assignment.submissions || assignment.submissions.length === 0) ? (
            <small className="text-muted">No submissions yet.</small>
          ) : (
            assignment.submissions.map((sub) => (
              <div key={sub._id} className="p-2 border rounded mb-2 small">
                <div className="d-flex justify-content-between align-items-center mb-2">
                  <div>
                    <strong>{sub.student?.fullName}</strong> (@{sub.student?.nickname} • {sub.student?.registerNumber})
                  </div>
                  <a href={sub.fileUrl} target="_blank" rel="noreferrer" className="btn btn-outline-primary btn-sm">
                    <FaFileAlt className="me-1" /> {sub.fileName}
                  </a>
                </div>
                <div className="d-flex gap-2 flex-wrap">
                  <Form.Control
                    size="sm"
                    placeholder="Grade (e.g. A)"
                    style={{ maxWidth: 110 }}
                    defaultValue={sub.grade}
                    onChange={(e) =>
                      setReviewForm((p) => ({ ...p, [sub._id]: { ...p[sub._id], grade: e.target.value } }))
                    }
                  />
                  <Form.Control
                    size="sm"
                    placeholder="Structured faculty feedback..."
                    className="flex-grow-1"
                    defaultValue={sub.feedback}
                    onChange={(e) =>
                      setReviewForm((p) => ({ ...p, [sub._id]: { ...p[sub._id], feedback: e.target.value } }))
                    }
                  />
                  <Button size="sm" variant="success" onClick={() => handleReview(sub._id)}>
                    Save Review
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
