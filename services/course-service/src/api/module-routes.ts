import {ModuleService} from "../application/module-service.js";
import {Router} from "express";
import {requireServiceRole} from "../security/require-role.js";

export function moduleRouter(module: ModuleService) {
    const r = Router();

    r.get('/:course', requireServiceRole('admin','student','instructor'),async (req, res) => {
        let courseId = req.params.course;
        let specPage = req.query.specPage;

        let out = await module.getModules(courseId,specPage);

        return res.status(200).json(out)

    })

     r.post('/', requireServiceRole('admin','instructor'),async (req, res) => {
            const {title,pageContent,category,course,afterId,beforeId} = req.body;
            let out = await module.createModule(title,pageContent,category,afterId,beforeId,course);
            return res.status(201).json(out);
    })

     r.put('/:id/content', requireServiceRole('admin','instructor'),async (req, res) => {
        const id = req.params.id;
        let out = await module.updateContent(req.body.pageContent,id);
        return res.status(200).json(out.foundModule);

    })
     r.post('/category', requireServiceRole('admin','instructor'),async (req, res) => {
            const {course,title} = req.body;
            let newCat = await module.createCat(course,title);

            res.status(201).json(newCat)
    })



    return r;
}