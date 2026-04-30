import {ModuleService} from "../application/module-service.js";
import {Router} from "express";
import {requireServiceRole} from "../security/require-role.js";
import {createInternalClient} from "../infrastructure/internal-client.js";
import {CourseService} from "../application/course-service.js";

export function moduleRouter(module: ModuleService, course:CourseService) {
    const r = Router();

    const callContentService = createInternalClient({
        serviceName: 'content-service',
        serviceSecret: process.env.SERVICE_JWT_SECRET!
    })

    const callTranslateService = createInternalClient({
        serviceName:'localization-service',
        serviceSecret: process.env.SERVICE_JWT_SECRET!
    })

    r.get('/:course', requireServiceRole('admin', 'student', 'instructor'), async (req, res) => {
        let courseId = req.params.course;
        let specPage = req.query.specPage;
        let paths = JSON.parse(atob(<string>req.headers['x-system-paths']))
        const user = (req as any).user;
        let courseData:{ courses: any[] } = await course.getCourses('spec',user.sub,courseId);
        console.log(courseData);
        console.log(user)
        let out = await module.getModules(courseId, specPage);

        if (specPage) {
            // @ts-ignore
            const r = await callContentService(paths.content!, `locate-files/${courseId}/${out.found._id}`, user, {method: 'GET'},req.headers)
            if (!r.ok) {
                console.log(r)
                return res.sendStatus(400);
            }
            let data = await r.json();
            // @ts-ignore
            out.found.files = data.files;
            if (req.headers['x-user-lang'] && req.headers['x-user-lang'] !== 'en') {
                console.log('NOT ENGLISH')
                const t = await callTranslateService(paths.local!, `/`, user, {method: 'POST',body:JSON.stringify({
                        //@ts-ignore
                        text:out.found.pageContent,
                        targetLang:req.headers['x-user-lang']
                    }),headers: { "Content-Type": "application/json" }},req.headers)

                if (!t.ok) {
                    return res.sendStatus(400);
                }
                let tData = await t.json();
                //@ts-ignore
                out.found.pageContent = tData.text;
            }
            return res.status(200).json({found:out.found,isOwner:courseData.courses[0].isOwner,isInstructor:courseData.courses[0].isInstructor})
        } else {
            return res.status(200).json({...out,isOwner:courseData.courses[0].isOwner,isInstructor:courseData.courses[0].isInstructor})
        }


    })

    r.post('/', requireServiceRole('admin', 'instructor'), async (req, res) => {
        const {title, pageContent, category, course, afterId, beforeId} = req.body;
        let out = await module.createModule(title, pageContent, category, afterId, beforeId, course);
        return res.status(201).json(out);
    })

    r.put('/:id/content', requireServiceRole('admin', 'instructor'), async (req, res) => {
        const id = req.params.id;
        let out = await module.updateContent(req.body.pageContent, id);
        return res.status(200).json(out.foundModule);

    })
    r.post('/category', requireServiceRole('admin', 'instructor'), async (req, res) => {
        const {course, title} = req.body;
        let newCat = await module.createCat(course, title);

        res.status(201).json(newCat)
    })


    return r;
}