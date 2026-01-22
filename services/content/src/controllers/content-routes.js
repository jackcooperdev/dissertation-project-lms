const {
    handleContentUpload, getContent
} = require("../services/content")

const {uploadFile, generateURL} = require("../services/s3")
const courseModel = require("@shared/config/models/course")
const assignmentModel = require("@shared/config/models/assignment")
const fileModel = require("@shared/config/models/file")

exports.handleContentUpload = async (req, res) => {
    try {
        const result = await handleContentUpload(req.body, req.file, req.user, courseModel, assignmentModel, fileModel, uploadFile, generateURL)

        if (result.error) {
            return res.status(result.status).json({error: result.error})
        }

        res.json(result.data)
    } catch (e) {
        console.error(e)
        res.error(e)
    }
}

exports.getContent = async (req, res) => {
    try {
        const result = await getContent(req.params.id, fileModel, generateURL)

        if (result.error) {
            return res.status(result.status).json({error: result.error})
        }

        res.json(result.data)
    } catch (e) {
        console.error(e)
        res.status(500).json({error: "Unable to stream asset"})
    }
}
