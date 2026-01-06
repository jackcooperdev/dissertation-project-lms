// Assignments
// noinspection DuplicatedCode

const mongoose = require("mongoose");
const assignment = require('@shared/config/models/assignment');
const courseModel = require('@shared/config/models/course');
const submissionModel = require('@shared/config/models/submission');
const moduleSchema = require("@shared/config/models/module");

// CRUD Operations for Assignments
exports.getAssignments = async (req, res) => {
    let {courseId, assignmentId} = req.query;

    if (!courseId) {
        return res.status(400).json({message: 'Course not found'});
    }

    let isTeach = false;


    // TODO Teacher Opts
    if (assignmentId) {
        let assignments = await assignment.findOne({course: courseId, _id: assignmentId})
        res.status(200).json({assignment: assignments});
    } else {
        let assignments = await assignment.find({course: courseId}).select("_id title dueDate unlockAt").lean();
        for (let assignment of assignments) {
            let subFound = false;
            let hasSub = await submissionModel.findOne({assignment:assignment._id,student:req.user._id});
            if (hasSub)  {
                subFound = true;
            }
            assignment['submitted'] = subFound;
        }

        res.status(200).json({assignments: assignments});
    }


}

exports.createSubmission = async (req, res) => {
    let {courseId, assignmentId} = req.query;
    let {files} = req.body;

    if (req.user.role === 'student') {
        let newSub = new submissionModel({
            files: files,
            assignment: assignmentId,
            course: courseId,
            student: req.user._id
        })

        await newSub.save();
        res.status(200).json({message: 'Submission created successfully'});

    } else {
        res.status(400).json({message: 'Invalid user'});
    }


}

exports.getSubmission = async (req, res) => {
    let {assignmentId} = req.query;
    if (req.user.role === 'student') {
        let foundSub = await submissionModel.findOne({assignment: assignmentId, student: req.user._id}).populate("files")
        res.status(200).json({submission: foundSub});
    } else {
        let assignmentData = await assignment.findOne({_id: assignmentId});
        let courseInfo = await courseModel.findOne({_id: assignmentData.course}).select("students").populate({path:'students'});
        console.log(courseInfo.students)
        let foundSubs = await submissionModel.find({assignment: assignmentId}).populate("files")
        res.status(200).json({submissions: foundSubs, course:courseInfo,assignment: assignmentData});
    }
}

exports.updateContent =  async (req, res, next) => {
    let {pageContent} = req.body;
    let {id}  = req.params;

    let foundModule = await assignment.findOne({_id:id});

    if (!foundModule) return res.status(400).json({error: 'Module not found'});

    foundModule.description = pageContent;

    foundModule.save();

    res.status(200).json({message: 'updated'});

}

exports.gradeAssignment =  async (req, res, next) => {
    let {grade} = req.body;
    let {id}  = req.params;

    let foundModule = await submissionModel.findOne({_id:id});

    if (!foundModule) return res.status(400).json({error: 'Module not found'});

    foundModule.graded = true;
    foundModule.grade = grade;

    foundModule.save();

    res.status(200).json({message: 'updated'});

}
exports.createAssignment = async (req, res) => {
    let {title, course, description, dueDate, maxMarks, content, unlockAt, submissionMetaData} = req.body;

    // Check if Owner or Instructor of course

    let courseInfo = await courseModel.findOne({_id: course});
    let user = new mongoose.Types.ObjectId(req.user._id);
    if (courseInfo.owner.toString() !== user.toString() && !courseInfo.instructors.includes(user)) {
        return res.status(401).send({message: 'Not Authorized'});
    }

    // Apply Default Unlock
    if (!unlockAt) {
        unlockAt = Math.round(new Date().getTime());
    }

    // Validate Due Date is after unlock date

    if (dueDate < unlockAt) {
        return res.status(400).send({message: 'Due Date cannot be before unlock date!'})
    }


    let itemID = new mongoose.Types.ObjectId();

    let newA = new assignment({
        _id: itemID,
        title,
        course,
        description,
        dueDate,
        createdBy: user,
        maxMarks,
        unlockAt,
        content,
        submissionMetaData
    })

    await newA.save();

    res.status(201).send({message: 'Assignment created successfully', data: newA});
};
