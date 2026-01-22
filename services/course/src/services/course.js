const mongoose = require('mongoose')

const DEFAULT_WELCOME_PAGE =
  'IyBXZWxjb21lIHRvIENTQzAwMDEKClRoaXMgaXMgKipNYXJrZG93bioqIGNvbnRlbnQuCgpUaGlzIGlzIGEgZHVtbXkgd2VsY29tZSBwYWdlIHBsZWFzZSBlZGl0IGZvciB5b3VyIGNvdXJzZQ=='

// -------------------------
// Helpers
// -------------------------
function generateRandomAlphanumericCode(length = 4) {
  const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let result = ''

  for (let i = 0; i < length; i++) {
    const randomIndex = Math.floor(Math.random() * characters.length)
    result += characters.charAt(randomIndex)
  }

  return result
}

// -------------------------
// Services
// -------------------------
async function getCourses({
  courseModel,
  type,
  userId
}) {
  const courseGetTypes = {
    all: { hideFromGlobal: false },
    assigned: {
      $or: [
        { owner: userId },
        { instructors: userId },
        { students: userId }
      ]
    }
  }

  if (!courseGetTypes[type]) {
    throw new Error('INVALID_TYPE')
  }

  const courses = await courseModel.find(courseGetTypes[type])
  return { courses }
}

async function createCourse({
  courseModel,
  moduleModel,
  body,
  userId
}) {
  const {
    title,
    description,
    hideFromGlobal,
    courseCode
  } = body

  const joinCode = generateRandomAlphanumericCode(6)
  const internalIdent = generateRandomAlphanumericCode(5)
  const cId = new mongoose.Types.ObjectId()

  const newCourse = new courseModel({
    _id: cId,
    title,
    courseCode,
    description,
    joinCode,
    owner: userId,
    internalIdent,
    hideFromGlobal: hideFromGlobal || false,
    joinFromCode: true
  })

  await newCourse.save()

  const defaultPage = new moduleModel({
    title: 'MAIN_PAGE',
    pageContent: DEFAULT_WELCOME_PAGE,
    course: cId,
    locked: true
  })

  await defaultPage.save()

  return { message: 'created successfully', newCourse }
}

async function editCourse({
  courseModel,
  id,
  body,
  userId
}) {
  const course = await courseModel.findById(id)

  if (!course) {
    throw new Error('NOT_FOUND')
  }

  if (String(course.owner) !== String(userId)) {
    throw new Error('UNAUTHORIZED')
  }

  const {
    title,
    description,
    hideFromGlobal,
    joinFromCode,
    courseCode
  } = body

  if (title !== undefined) course.title = title
  if (description !== undefined) course.description = description
  if (courseCode !== undefined) course.courseCode = courseCode

  if (hideFromGlobal !== undefined) {
    course.hideFromGlobal = hideFromGlobal
  }

  if (joinFromCode !== undefined) {
    course.joinFromCode = joinFromCode

    if (joinFromCode) {
      course.joinCode = generateRandomAlphanumericCode(6)
    } else {
      course.joinCode = ''
    }
  }

  await course.save()

  return {
    message: 'Course updated successfully',
    updatedCourse: course
  }
}

async function deleteCourse({
  courseModel,
  id,
  userId
}) {
  const course = await courseModel.findById(id)

  if (!course) {
    throw new Error('NOT_FOUND')
  }

  if (String(course.owner) !== String(userId)) {
    throw new Error('UNAUTHORIZED')
  }

  await course.deleteOne()

  return {
    message: 'Course deleted successfully',
    courseId: id
  }
}

async function joinCourseByCode({
  courseModel,
  code,
  user
}) {
  const foundCourse = await courseModel.findOne({ joinCode: code })

  if (!foundCourse) {
    throw new Error('NOT_FOUND')
  }

  if (String(foundCourse.owner) === String(user._id)) {
    throw new Error('OWNER_CANNOT_JOIN')
  }

  if (user.role === 'admin' || user.role === 'teacher') {
    if (!foundCourse.instructors.includes(user._id)) {
      foundCourse.instructors.push(user._id)
    }
  } else {
    if (!foundCourse.students.includes(user._id)) {
      foundCourse.students.push(user._id)
    }
  }

  await foundCourse.save()

  return { message: 'success' }
}

// -------------------------
module.exports = {
  getCourses,
  createCourse,
  editCourse,
  deleteCourse,
  joinCourseByCode,

  // exported for unit tests
  generateRandomAlphanumericCode
}
