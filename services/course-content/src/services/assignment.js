const mongoose = require('mongoose')


async function getAssignments({assignmentModel, submissionModel, courseId, assignmentId, userId}) {
    if (!courseId) {
        throw new Error('COURSE_NOT_FOUND')
    }

    // Single assignment
    if (assignmentId) {
        const assignment = await assignmentModel.findOne({
            course: courseId, _id: assignmentId
        })

        return {assignment}
    }

    // Assignment list with submission flags
    const assignments = await assignmentModel
        .find({course: courseId})
        .select('_id title dueDate unlockAt')
        .lean()

    for (const a of assignments) {
        const hasSub = await submissionModel.findOne({
            assignment: a._id, student: userId
        })

        a.submitted = !!hasSub
    }

    return {assignments}
}


async function createSubmission({submissionModel, role, files, assignmentId, courseId, userId}) {
    if (role !== 'student') {
        throw new Error('INVALID_USER')
    }

    const newSub = new submissionModel({
        files, assignment: assignmentId, course: courseId, student: userId
    })

    await newSub.save()

    return {message: 'Submission created successfully'}
}

async function getSubmission({submissionModel, assignmentModel, courseModel, role, assignmentId, userId}) {
    // Student view
    if (role === 'student') {
        const foundSub = await submissionModel
            .findOne({assignment: assignmentId, student: userId})
            .populate('files')

        return {submission: foundSub}
    }

    // Instructor / teacher view
    const assignmentData = await assignmentModel.findOne({
        _id: assignmentId
    })

    const courseInfo = await courseModel
        .findOne({_id: assignmentData.course})
        .select('students')
        .populate({path: 'students'})

    const foundSubs = await submissionModel
        .find({assignment: assignmentId})
        .populate('files')

    return {
        submissions: foundSubs, course: courseInfo, assignment: assignmentData
    }
}

async function updateContent({assignmentModel, id, pageContent}) {
    const foundModule = await assignmentModel.findOne({_id: id})

    if (!foundModule) {
        throw new Error('NOT_FOUND')
    }

    foundModule.description = pageContent
    await foundModule.save()

    return {message: 'updated'}
}


async function gradeAssignment({submissionModel, id, grade}) {
    const foundModule = await submissionModel.findOne({_id: id})

    if (!foundModule) {
        throw new Error('NOT_FOUND')
    }

    foundModule.graded = true
    foundModule.grade = grade

    await foundModule.save()

    return {message: 'updated'}
}

async function createAssignment({assignmentModel, courseModel, body, userId}) {
    const {
        title, course, description, dueDate, maxMarks, content, unlockAt, submissionMetaData
    } = body

    const courseInfo = await courseModel.findOne({_id: course})
    const user = new mongoose.Types.ObjectId(userId)

    if (courseInfo.owner.toString() !== user.toString() && !courseInfo.instructors.includes(user)) {
        throw new Error('NOT_AUTHORIZED')
    }

    const finalUnlock = unlockAt || Date.now()

    if (dueDate < finalUnlock) {
        throw new Error('INVALID_DATES')
    }

    const newA = new assignmentModel({
        _id: new mongoose.Types.ObjectId(),
        title,
        course,
        description,
        dueDate,
        createdBy: user,
        maxMarks,
        unlockAt: finalUnlock,
        content,
        submissionMetaData
    })

    await newA.save()

    return {
        message: 'Assignment created successfully', data: newA
    }
}

module.exports = {
    getAssignments, createSubmission, getSubmission, updateContent, gradeAssignment, createAssignment
}
