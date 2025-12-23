const courseModel = require('@shared/config/models/course');
const mongoose = require("mongoose");
const moduleSchema = require('@shared/config/models/module');

const DEFAULT_WELCOME_PAGE = "IyBXZWxjb21lIHRvIENTQzAwMDEKClRoaXMgaXMgKipNYXJrZG93bioqIGNvbnRlbnQuCgpUaGlzIGlzIGEgZHVtbXkgd2VsY29tZSBwYWdlIHBsZWFzZSBlZGl0IGZvciB5b3VyIGNvdXJzZQ==";

exports.getCourse = type => async (req, res) => {

    let courseGetTypes = {
        'all': {hideFromGlobal: false},
        'assigned': {
            $or: [
                {owner: req.user._id},
                {instructors: req.user._id},
                {students: req.user._id}
            ]
        }
    }


    const allCourses = await courseModel.find(courseGetTypes[type], undefined, undefined).select("-joinCode");
    res.json({courses:allCourses});
}


function generateRandomAlphanumericCode(length = 4) {
    // Define the set of characters to choose from (0-9 and A-Z)
    const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';

    // Get the length of the character set
    const charactersLength = characters.length;

    // Loop 'length' times (default is 4)
    for (let i = 0; i < length; i++) {
        // 1. Generate a random index number between 0 and charactersLength - 1
        const randomIndex = Math.floor(Math.random() * charactersLength);

        // 2. Append the character at that random index to the result string
        result += characters.charAt(randomIndex);
    }

    return result;
}

exports.createCourse = async (req, res) => {
    const {title, description, hideFromGlobal, joinFromCode, courseCode} = req.body;

    try {

        let joinCode = '';

        if (joinFromCode) {
            joinCode = generateRandomAlphanumericCode(6);
        }
        let internalIdent = generateRandomAlphanumericCode(5);
        let cId = new  mongoose.Types.ObjectId();
        const newCourse = new courseModel({
            _id:cId,
            title,
            courseCode,
            description,
            joinCode,
            owner: req.user._id,
            internalIdent,
            hideFromGlobal: hideFromGlobal || false,
            joinFromCode: joinFromCode || false,
        });

        await newCourse.save();

        // Create Welcome Page

        let defaultPage = new moduleSchema({
            title:'MAIN_PAGE',
            pageContent:DEFAULT_WELCOME_PAGE,
            course:cId,
            locked:true,
        })

        await defaultPage.save();

        res.json({message: 'created successfully', newCourse});
    } catch (e) {
        res.error(e)
    }


}

exports.editCourse = async (req, res) => {
    const { id } = req.query;
    const {
        title,
        description,
        hideFromGlobal,
        joinFromCode,
        courseCode
    } = req.body;

    try {
        const course = await courseModel.findById(id);

        if (!course) {
            return res.status(404).json({ error: "Course not found" });
        }

        if (String(course.owner) !== String(req.user._id)) {
            return res.status(403).json({ error: "Unauthorized to edit this course" });
        }

        if (title !== undefined) course.title = title;
        if (description !== undefined) course.description = description;
        if (courseCode !== undefined) course.courseCode = courseCode;

        if (hideFromGlobal !== undefined) {
            course.hideFromGlobal = hideFromGlobal;
        }

        if (joinFromCode !== undefined) {
            course.joinFromCode = joinFromCode;

            if (joinFromCode) {
                course.joinCode = generateRandomAlphanumericCode(6);
            } else {
                course.joinFromCode = false;
                course.joinCode = '';
            }
        }
        await course.save();

        return res.json({
            message: "Course updated successfully",
            updatedCourse: course
        });

    } catch (e) {
        return res.status(500).json({ error: e.message || e });
    }
};

exports.deleteCourse = async (req, res) => {
    const { id } = req.query;

    try {
        const course = await courseModel.findById(id);

        if (!course) {
            return res.status(404).json({ error: "Course not found" });
        }

        if (String(course.owner) !== String(req.user._id)) {
            return res.status(403).json({ error: "Unauthorized to delete this course" });
        }

        await course.deleteOne();

        return res.json({
            message: "Course deleted successfully",
            courseId: id
        });

    } catch (e) {
        return res.status(500).json({ error: e.message || e });
    }
};



exports.joinCourseByCode = async (req, res) => {
    const {code} = req.body;
    try {
        console.log('helo')
        const foundCourse = await courseModel.findOne({joinCode:code});

        if (!foundCourse) {
            return res.error('Could not find course');
        } else {
            if (foundCourse.owner.toString() === req.user._id) {
                return res.error('You are the owner of this course. You cannot join as a student.');
            }

            if (req.user.role === 'admin' || req.user.role === 'teacher') {
                if (!foundCourse.instructors.includes(req.user._id)) {
                    foundCourse.instructors.push(req.user._id);
                    await foundCourse.save();
                }
            } else {
                if (!foundCourse.students.includes(req.user._id)) {
                    foundCourse.students.push(req.user._id);
                    await foundCourse.save();
                }
            }
            res.status(200).json({message: 'success'});
        }
    } catch (e) {
        res.error(e)
    }
}