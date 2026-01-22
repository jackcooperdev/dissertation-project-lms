import { describe, it, expect, vi, beforeEach } from 'vitest'

import {
  getCourses,
  createCourse,
  editCourse,
  deleteCourse,
  joinCourseByCode,
  generateRandomAlphanumericCode
} from '../../course/src/services/course.js'


// Helpers

function mockCourse(overrides = {}) {
  return {
    _id: 'course1',
    title: 'Test Course',
    owner: 'user1',
    instructors: [],
    students: [],
    hideFromGlobal: false,
    joinFromCode: true,
    joinCode: 'ABC123',
    save: vi.fn(),
    deleteOne: vi.fn(),
    ...overrides
  }
}

function mockCourseModel() {
  return {
    find: vi.fn(),
    findById: vi.fn(),
    findOne: vi.fn()
  }
}

function mockModuleModel() {
  return vi.fn().mockImplementation(() => ({
    save: vi.fn()
  }))
}


// Tests

describe('FR2.x Course Service Rules', () => {
  let courseModel: any
  let moduleModel: any

  beforeEach(() => {
    courseModel = mockCourseModel()
    moduleModel = mockModuleModel()
  })

  
  // Helper Tests
  
  it('generates alphanumeric join codes of correct length', () => {
    const code = generateRandomAlphanumericCode(6)

    expect(code).toHaveLength(6)
    expect(code).toMatch(/^[A-Z0-9]+$/)
  })

  
  // getCourses
  
  it('returns all global courses', async () => {
    const fakeCourses = [mockCourse(), mockCourse()]
    courseModel.find.mockResolvedValue(fakeCourses)

    const result = await getCourses({
      courseModel,
      type: 'all',
      userId: 'user1'
    })

    expect(courseModel.find).toHaveBeenCalledWith({ hideFromGlobal: false })
    expect(result.courses).toEqual(fakeCourses)
  })

  it('returns only assigned courses', async () => {
    const fakeCourses = [mockCourse()]
    courseModel.find.mockResolvedValue(fakeCourses)

    const result = await getCourses({
      courseModel,
      type: 'assigned',
      userId: 'user1'
    })

    expect(courseModel.find).toHaveBeenCalled()
    expect(result.courses).toEqual(fakeCourses)
  })

  it('throws on invalid course type', async () => {
    await expect(
      getCourses({
        courseModel,
        type: 'invalid',
        userId: 'user1'
      })
    ).rejects.toThrow('INVALID_TYPE')
  })


  
  // editCourse
  
  it('updates course when owner edits', async () => {
    const course = mockCourse({
      save: vi.fn()
    })

    courseModel.findById.mockResolvedValue(course)

    const result = await editCourse({
      courseModel,
      id: 'course1',
      userId: 'user1',
      body: {
        title: 'Updated',
        hideFromGlobal: true
      }
    })

    expect(course.title).toBe('Updated')
    expect(course.hideFromGlobal).toBe(true)
    expect(course.save).toHaveBeenCalled()
    expect(result.message).toBe('Course updated successfully')
  })

  it('throws if course not found', async () => {
    courseModel.findById.mockResolvedValue(null)

    await expect(
      editCourse({
        courseModel,
        id: 'course1',
        userId: 'user1',
        body: {}
      })
    ).rejects.toThrow('NOT_FOUND')
  })

  it('throws if non-owner tries to edit', async () => {
    const course = mockCourse({ owner: 'someone-else' })
    courseModel.findById.mockResolvedValue(course)

    await expect(
      editCourse({
        courseModel,
        id: 'course1',
        userId: 'user1',
        body: {}
      })
    ).rejects.toThrow('UNAUTHORIZED')
  })

  
  // deleteCourse
  
  it('deletes course if owner', async () => {
    const course = mockCourse({
      deleteOne: vi.fn()
    })

    courseModel.findById.mockResolvedValue(course)

    const result = await deleteCourse({
      courseModel,
      id: 'course1',
      userId: 'user1'
    })

    expect(course.deleteOne).toHaveBeenCalled()
    expect(result.message).toBe('Course deleted successfully')
  })

  it('throws if non-owner tries to delete', async () => {
    const course = mockCourse({ owner: 'nope' })
    courseModel.findById.mockResolvedValue(course)

    await expect(
      deleteCourse({
        courseModel,
        id: 'course1',
        userId: 'user1'
      })
    ).rejects.toThrow('UNAUTHORIZED')
  })

  
  // joinCourseByCode
  
  it('allows student to join course', async () => {
    const course = mockCourse({
      students: [],
      save: vi.fn()
    })

    courseModel.findOne.mockResolvedValue(course)

    const result = await joinCourseByCode({
      courseModel,
      code: 'ABC123',
      user: { _id: 'student1', role: 'student' }
    })

    expect(course.students).toContain('student1')
    expect(course.save).toHaveBeenCalled()
    expect(result.message).toBe('success')
  })

  it('adds teacher as instructor', async () => {
    const course = mockCourse({
      instructors: [],
      save: vi.fn()
    })

    courseModel.findOne.mockResolvedValue(course)

    await joinCourseByCode({
      courseModel,
      code: 'ABC123',
      user: { _id: 'teacher1', role: 'teacher' }
    })

    expect(course.instructors).toContain('teacher1')
  })

  it('blocks owner from joining own course', async () => {
    const course = mockCourse({
      owner: 'user1'
    })

    courseModel.findOne.mockResolvedValue(course)

    await expect(
      joinCourseByCode({
        courseModel,
        code: 'ABC123',
        user: { _id: 'user1', role: 'student' }
      })
    ).rejects.toThrow('OWNER_CANNOT_JOIN')
  })

  it('throws if join code not found', async () => {
    courseModel.findOne.mockResolvedValue(null)

    await expect(
      joinCourseByCode({
        courseModel,
        code: 'BADCODE',
        user: { _id: 'user1', role: 'student' }
      })
    ).rejects.toThrow('NOT_FOUND')
  })
})
