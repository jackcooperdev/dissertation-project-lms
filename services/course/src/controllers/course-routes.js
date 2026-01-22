const courseModel = require('@shared/config/models/course')
const moduleSchema = require('@shared/config/models/module')

const {
  getCourses,
  createCourse,
  editCourse,
  deleteCourse,
  joinCourseByCode
} = require('../services/course')

// -------------------------
exports.getCourse = type => async (req, res) => {
  try {
    const result = await getCourses({
      courseModel,
      type,
      userId: req.user._id
    })

    res.json(result)
  } catch (e) {
    res.status(400).json({ error: e.message })
  }
}

// -------------------------
exports.createCourse = async (req, res) => {
  try {
    const result = await createCourse({
      courseModel,
      moduleModel: moduleSchema,
      body: req.body,
      userId: req.user._id
    })

    res.json(result)
  } catch (e) {
    res.status(500).json({ error: e.message })
  }
}

// -------------------------
exports.editCourse = async (req, res) => {
  try {
    const result = await editCourse({
      courseModel,
      id: req.query.id,
      body: req.body,
      userId: req.user._id
    })

    res.json(result)
  } catch (e) {
    if (e.message === 'NOT_FOUND') {
      return res.status(404).json({ error: 'Course not found' })
    }
    if (e.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'Unauthorized to edit this course' })
    }
    res.status(500).json({ error: e.message })
  }
}

// -------------------------
exports.deleteCourse = async (req, res) => {
  try {
    const result = await deleteCourse({
      courseModel,
      id: req.query.id,
      userId: req.user._id
    })

    res.json(result)
  } catch (e) {
    if (e.message === 'NOT_FOUND') {
      return res.status(404).json({ error: 'Course not found' })
    }
    if (e.message === 'UNAUTHORIZED') {
      return res.status(403).json({ error: 'Unauthorized to delete this course' })
    }
    res.status(500).json({ error: e.message })
  }
}

// -------------------------
exports.joinCourseByCode = async (req, res) => {
  try {
    const result = await joinCourseByCode({
      courseModel,
      code: req.body.code,
      user: req.user
    })

    res.json(result)
  } catch (e) {
    res.status(400).json({ error: e.message })
  }
}
