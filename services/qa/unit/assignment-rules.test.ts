import { describe, it, expect, vi, beforeEach } from 'vitest'
import {
  getAssignments,
  createSubmission,
  getSubmission,
  updateContent,
  gradeAssignment,
  createAssignment
} from '../../course-content/src/services/assignment.js'


function mockAssignmentModel() {
  return {
    find: vi.fn(),
    findOne: vi.fn()
  }
}

function mockSubmissionModel() {
  return {
    find: vi.fn(),
    findOne: vi.fn(),
    save: vi.fn()
  }
}

function mockCourseModel() {
  return {
    findOne: vi.fn()
  }
}

// Fake mongoose doc
function fakeDoc(data: any = {}) {
  return {
    ...data,
    save: vi.fn()
  }
}



describe('FR1.3 Assignment Rules (Service Layer)', () => {
  let assignmentModel: any
  let submissionModel: any
  let courseModel: any

  const userId = '6960edaa5bfb62206ad7ee5a'
  const assignmentId = '6960edaa5bfb62206ad7ee5b'
  const courseId = '6960edaa5bfb62206ad7ee5c'

  beforeEach(() => {
    assignmentModel = mockAssignmentModel()
    submissionModel = mockSubmissionModel()
    courseModel = mockCourseModel()
  })


  it('throws error if courseId is missing', async () => {
    expect(
        getAssignments({
          assignmentModel,
          submissionModel,
          courseId: null,
          assignmentId: null,
          userId
        })
    ).rejects.toThrow('COURSE_NOT_FOUND')
  })

  it('returns a single assignment when assignmentId is provided', async () => {
    assignmentModel.findOne.mockResolvedValue({ _id: assignmentId })

    const result = await getAssignments({
      assignmentModel,
      submissionModel,
      courseId,
      assignmentId,
      userId
    })

    expect(assignmentModel.findOne).toHaveBeenCalled()
    expect(result.assignment._id).toBe(assignmentId)
  })

  it('marks assignments as submitted when a submission exists', async () => {
    assignmentModel.find.mockReturnValue({
      select: () => ({
        lean: async () => [{ _id: assignmentId }]
      })
    })

    submissionModel.findOne.mockResolvedValue({ _id: 'sub1' })

    const result = await getAssignments({
      assignmentModel,
      submissionModel,
      courseId,
      assignmentId: null,
      userId
    })

    expect(result.assignments[0].submitted).toBe(true)
  })


  it('rejects submission from non-student role', async () => {
    expect(
        createSubmission({
          submissionModel,
          role: 'teacher',
          files: [],
          assignmentId,
          courseId,
          userId
        })
    ).rejects.toThrow('INVALID_USER')
  })

  it('creates submission for student role', async () => {
    const fakeSave = vi.fn()
    submissionModel.mockImplementation = function () {
      return { save: fakeSave }
    }

    const result = await createSubmission({
      submissionModel: function (this: any, data: any) {
        return fakeDoc(data)
      } as any,
      role: 'student',
      files: ['file1'],
      assignmentId,
      courseId,
      userId
    })

    expect(result.message).toBe('Submission created successfully')
  })

  it('returns student submission view', async () => {
    submissionModel.findOne.mockReturnValue({
      populate: async () => ({ _id: 'sub1' })
    })

    const result = await getSubmission({
      submissionModel,
      assignmentModel,
      courseModel,
      role: 'student',
      assignmentId,
      userId
    })

    expect(result.submission._id).toBe('sub1')
  })

  it('returns instructor submission list view', async () => {
    assignmentModel.findOne.mockResolvedValue({ course: courseId })

    courseModel.findOne.mockReturnValue({
      select: () => ({
        populate: async () => ({ students: ['s1', 's2'] })
      })
    })

    submissionModel.find.mockReturnValue({
      populate: async () => [{ _id: 'sub1' }]
    })

    const result = await getSubmission({
      submissionModel,
      assignmentModel,
      courseModel,
      role: 'teacher',
      assignmentId,
      userId
    })

    expect(result.submissions.length).toBe(1)
    expect(result.course.students.length).toBe(2)
  })


  it('throws if assignment not found when updating content', async () => {
    assignmentModel.findOne.mockResolvedValue(null)

    expect(
        updateContent({
          assignmentModel,
          id: assignmentId,
          pageContent: 'test'
        })
    ).rejects.toThrow('NOT_FOUND')
  })

  it('updates assignment content successfully', async () => {
    const doc = fakeDoc({ description: '' })
    assignmentModel.findOne.mockResolvedValue(doc)

    const result = await updateContent({
      assignmentModel,
      id: assignmentId,
      pageContent: 'new content'
    })

    expect(doc.description).toBe('new content')
    expect(doc.save).toHaveBeenCalled()
    expect(result.message).toBe('updated')
  })


  it('throws if submission not found during grading', async () => {
    submissionModel.findOne.mockResolvedValue(null)

    expect(
        gradeAssignment({
          submissionModel,
          id: 'sub123',
          grade: 80
        })
    ).rejects.toThrow('NOT_FOUND')
  })

  it('grades submission successfully', async () => {
    const doc = fakeDoc({ graded: false, grade: null })
    submissionModel.findOne.mockResolvedValue(doc)

    const result = await gradeAssignment({
      submissionModel,
      id: 'sub123',
      grade: 95
    })

    expect(doc.graded).toBe(true)
    expect(doc.grade).toBe(95)
    expect(doc.save).toHaveBeenCalled()
    expect(result.message).toBe('updated')
  })


  it('rejects unauthorized user creating assignment', async () => {
    courseModel.findOne.mockResolvedValue({
      owner: '6960edaa5bfb62206ad7ee5d',
      instructors: []
    })

    expect(
        createAssignment({
          assignmentModel,
          courseModel,
          body: {
            title: 'A1',
            course: courseId,
            dueDate: Date.now() + 1000
          },
          userId
        })
    ).rejects.toThrow('NOT_AUTHORIZED')
  })

  it('rejects invalid due date before unlock date', async () => {
    courseModel.findOne.mockResolvedValue({
      owner: userId,
      instructors: []
    })

    expect(
        createAssignment({
          assignmentModel: function (this: any, data: any) {
            return fakeDoc(data)
          } as any,
          courseModel,
          body: {
            title: 'A1',
            course: courseId,
            dueDate: 10,
            unlockAt: 20
          },
          userId
        })
    ).rejects.toThrow('INVALID_DATES')
  })

  it('creates assignment successfully', async () => {
    courseModel.findOne.mockResolvedValue({
      owner: userId,
      instructors: []
    })

    const result = await createAssignment({
      assignmentModel: function (this: any, data: any) {
        return fakeDoc(data)
      } as any,
      courseModel,
      body: {
        title: 'A1',
        course: courseId,
        dueDate: Date.now() + 10000
      },
      userId
    })

    expect(result.message).toBe('Assignment created successfully')
    expect(result.data).toBeDefined()
  })
})
