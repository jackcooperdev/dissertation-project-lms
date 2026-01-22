const mongoose = require("mongoose")

async function handleContentUpload(body, file, user, courseModel, assignmentModel, fileModel, uploadFile, generateURL) {
    if (!file) {
        return {status: 400, error: "No file uploaded"}
    }

    let {course, type, module, assignment} = body

    let key
    let version = 1

    if (type === "course") {
        const uniqueKey = new mongoose.Types.ObjectId()

        const courseInfo = await courseModel.findOne({_id: course})
        const userId = new mongoose.Types.ObjectId(user._id)

        if (courseInfo.owner.toString() !== userId.toString() && !courseInfo.instructors.includes(userId)) {
            return {status: 401, error: "Not Authorized"}
        }

        key = `${course}/course_content/${uniqueKey}`
    } else if (type === "submission") {
        if (!assignment) {
            return {status: 400, error: "No submission"}
        }

        const courseInfo = await courseModel.findOne({
            _id: course, students: user._id
        })

        if (!courseInfo) {
            return {status: 401, error: "Unauthorized"}
        }

        const alreadySubbed = await fileModel.findOne({
            assignment, uploader: user._id
        })

        if (alreadySubbed) {
            return {status: 400, error: "Already Submitted"}
        }

        const uniqueKey = new mongoose.Types.ObjectId()
        key = `${course}/assignments/${assignment}/${uniqueKey}`
    } else {
        return {status: 404, error: "Invalid upload type"}
    }

    // Create DB entry
    const fileID = new mongoose.Types.ObjectId()

    const entryData = new fileModel({
        _id: fileID, key, module, friendlyName: file.originalname, uploader: user._id, course
    })

    await entryData.save()
    await uploadFile(key, file.path, file)

    const signedUrl = await generateURL(key)

    return {
        status: 200, data: {
            url: signedUrl, path: `${process.env.NODE_ENV}/${key}`, meta: entryData
        }
    }
}

// --------------------

async function getContent(id, fileModel, generateURL) {
    const foundFile = await fileModel.findOne({_id: id})

    if (!foundFile) {
        return {status: 404, error: "File not found"}
    }

    const signedUrl = await generateURL(foundFile.key)

    return {
        status: 200, data: {
            url: signedUrl, meta: `${process.env.NODE_ENV}/${foundFile.key}`
        }
    }
}

module.exports = {
    handleContentUpload, getContent
}
