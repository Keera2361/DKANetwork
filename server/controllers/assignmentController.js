const Assignment = require('../models/Assignment');
const { uploadBufferToStorage } = require('../middleware/uploadMiddleware');
const { createAndEmitNotification } = require('../utils/notificationHelper');

exports.getAssignments = async (req, res) => {
  try {
    const { department } = req.query;
    const query = {};
    if (department && department !== 'All Departments') {
      query.department = department;
    }

    const assignments = await Assignment.find(query)
      .populate('createdBy', 'fullName nickname role department avatarUrl')
      .populate('submissions.student', 'fullName nickname registerNumber department avatarUrl')
      .sort({ dueDate: 1 });

    // Students only see their own submission; faculty/admin see all submissions
    const sanitized = assignments.map((a) => {
      const obj = a.toObject();
      if (req.user.role === 'student') {
        obj.submissions = obj.submissions.filter(
          (s) => s.student && s.student._id.toString() === req.user._id.toString()
        );
      }
      return obj;
    });

    res.status(200).json({ assignments: sanitized });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load assignments', error: err.message });
  }
};

exports.createAssignment = async (req, res) => {
  try {
    const { title, description, department, courseCode = '', dueDate } = req.body;
    if (!title || !description || !dueDate) {
      return res.status(400).json({ message: 'Title, description, and due date are required.' });
    }

    const assignment = await Assignment.create({
      title: title.trim(),
      description: description.trim(),
      department: (department || req.user.department).trim(),
      courseCode: courseCode.trim(),
      dueDate: new Date(dueDate),
      createdBy: req.user._id,
    });

    const populated = await assignment.populate('createdBy', 'fullName nickname role department avatarUrl');
    res.status(201).json({ assignment: populated });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create assignment', error: err.message });
  }
};

exports.submitDeliverable = async (req, res) => {
  try {
    const assignment = await Assignment.findById(req.params.id);
    if (!assignment) {
      return res.status(404).json({ message: 'Assignment not found.' });
    }
    if (!req.file && !req.body.fileUrl) {
      return res.status(400).json({ message: 'Upload a deliverable file or provide a link.' });
    }

    const fileUrl = req.file
      ? await uploadBufferToStorage(req.file, 'dkanetwork/assignments')
      : req.body.fileUrl;

    const existingIdx = assignment.submissions.findIndex(
      (s) => s.student.toString() === req.user._id.toString()
    );

    const payload = {
      student: req.user._id,
      fileUrl,
      fileName: req.file?.originalname || 'Project Deliverable',
      notes: req.body.notes || '',
    };

    if (existingIdx >= 0) {
      assignment.submissions[existingIdx] = {
        ...assignment.submissions[existingIdx].toObject(),
        ...payload,
      };
    } else {
      assignment.submissions.push(payload);
    }

    await assignment.save();

    const io = req.app.get('io');
    await createAndEmitNotification(io, {
      recipient: assignment.createdBy,
      type: 'assignment',
      title: 'New Assignment Submission',
      message: `@${req.user.nickname} (${req.user.registerNumber}) submitted "${assignment.title}".`,
      actionUrl: '/assignments',
      actor: req.user._id,
    });

    res.status(200).json({ message: 'Deliverable submitted successfully.' });
  } catch (err) {
    res.status(500).json({ message: 'Submission failed', error: err.message });
  }
};

exports.reviewSubmission = async (req, res) => {
  try {
    const { id, submissionId } = req.params;
    const { grade, feedback } = req.body;

    const assignment = await Assignment.findById(id);
    if (!assignment) return res.status(404).json({ message: 'Assignment not found.' });

    const submission = assignment.submissions.id(submissionId);
    if (!submission) return res.status(404).json({ message: 'Submission not found.' });

    submission.grade = grade || '';
    submission.feedback = feedback || '';
    submission.reviewedBy = req.user._id;
    submission.reviewedAt = new Date();
    await assignment.save();

    const io = req.app.get('io');
    await createAndEmitNotification(io, {
      recipient: submission.student,
      type: 'assignment',
      title: 'Assignment Feedback',
      message: `${req.user.fullName} reviewed "${assignment.title}": Grade ${grade || 'Reviewed'}${feedback ? ` — ${feedback}` : ''}`,
      actionUrl: '/assignments',
      actor: req.user._id,
    });

    res.status(200).json({ message: 'Review saved and student notified.' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to save review', error: err.message });
  }
};
