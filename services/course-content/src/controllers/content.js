
// Assignments
const mongoose = require("mongoose");


// CRUD Operations for Assignments
exports.createAssignment = async (req, res) => {
    const {title, course, description, dueDate, maxMarks, content, unlockAt} = req.body;

    res.sendStatus(200);
};
