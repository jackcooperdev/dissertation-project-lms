const assignment = require('@shared/config/models/assignment')
const courseModel = require('@shared/config/models/course')
const submissionModel = require('@shared/config/models/submission')

const assignmentService = require('../services/assignment')


exports.getAssignments = async (req, res) => {
  try {
    const result = await assignmentService.getAssignments({
      assignmentModel: assignment,
      submissionModel,
      courseId: req.query.courseId,
      assignmentId: req.query.assignmentId,
      userId: req.user._id
    })

    res.status(200).json(result)
  } catch (err) {
    if (err.message === 'COURSE_NOT_FOUND') {
      return res.status(400).json({ message: 'Course not found' })
    }

    res.status(500).json({ message: 'Internal error' })
  }
}


exports.createSubmission = async (req, res) => {
  try {
    const result = await assignmentService.createSubmission({
      submissionModel,
      role: req.user.role,
      files: req.body.files,
      assignmentId: req.query.assignmentId,
      courseId: req.query.courseId,
      userId: req.user._id
    })

    res.status(200).json(result)
  } catch (err) {
    if (err.message === 'INVALID_USER') {
      return res.status(400).json({ message: 'Invalid user' })
    }

    res.status(500).json({ message: 'Internal error' })
  }
}


exports.getSubmission = async (req, res) => {
  try {
    const result = await assignmentService.getSubmission({
      submissionModel,
      assignmentModel: assignment,
      courseModel,
      role: req.user.role,
      assignmentId: req.query.assignmentId,
      userId: req.user._id
    })

    res.status(200).json(result)
  } catch (err) {
    res.status(500).json({ message: 'Internal error' })
  }
}


exports.updateContent = async (req, res) => {
  try {
    const result = await assignmentService.updateContent({
      assignmentModel: assignment,
      id: req.params.id,
      pageContent: req.body.pageContent
    })

    res.status(200).json(result)
  } catch (err) {
    if (err.message === 'NOT_FOUND') {
      return res.status(400).json({ error: 'Module not found' })
    }

    res.status(500).json({ message: 'Internal error' })
  }
}


exports.gradeAssignment = async (req, res) => {
  try {
    const result = await assignmentService.gradeAssignment({
      submissionModel,
      id: req.params.id,
      grade: req.body.grade
    })

    res.status(200).json(result)
  } catch (err) {
    if (err.message === 'NOT_FOUND') {
      return res.status(400).json({ error: 'Module not found' })
    }

    res.status(500).json({ message: 'Internal error' })
  }
}


exports.createAssignment = async (req, res) => {
  try {
    const result = await assignmentService.createAssignment({
      assignmentModel: assignment,
      courseModel,
      body: req.body,
      userId: req.user._id
    })

    res.status(201).json(result)
  } catch (err) {
    if (err.message === 'NOT_AUTHORIZED') {
      return res.status(401).json({ message: 'Not Authorized' })
    }

    if (err.message === 'INVALID_DATES') {
      return res
        .status(400)
        .json({ message: 'Due Date cannot be before unlock date!' })
    }

    res.status(500).json({ message: 'Internal error' })
  }
}
