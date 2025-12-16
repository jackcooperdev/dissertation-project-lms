
// Assignments
const mongoose = require("mongoose");
const assignment = require('@shared/config/models/assignment');
const courseModel = require('@shared/config/models/course');


// CRUD Operations for Assignments
exports.createAssignment = async (req, res) => {
    let {title, course, description, dueDate, maxMarks, content, unlockAt,submissionMetaData} = req.body;

    // Check if Owner or Instructor of course

    let courseInfo = await courseModel.findOne({_id:course});
    let user =  new mongoose.Types.ObjectId(req.user._id);

    if (courseInfo.owner.toString() !== user.toString() && !courseInfo.instructors.includes(user)) {
         return res.status(401).send({message:'Not Authorized'});
    }

    // Apply Default Unlock
    if (!unlockAt) {
        unlockAt = Math.round(new Date().getTime());
    }

    // Validate Due Date is after unlock date

    if (dueDate < unlockAt) {
        return res.status(400).send({message:'Due Date cannot be before unlock date!'})
    }


    let itemID = new mongoose.Types.ObjectId();

    let newA =  new assignment({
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

    res.status(201).send({message:'Assignment created successfully',data:newA});
};
