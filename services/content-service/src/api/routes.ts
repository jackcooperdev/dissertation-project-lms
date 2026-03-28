import {ContentService} from "../application/content-service.js";
import {Router} from "express";
import {requireServiceRole} from "../security/require-role.js";
import multer from 'multer'

const upload = multer({dest:'uploads/'})

export function contentRouter(contentService: ContentService) {
    const r = Router();
    r.get('/:id', requireServiceRole('instructor','student'), async (req, res) => {
        let {id} = req.params;

        let url = await contentService.getContent(id);

        return res.status(200).json({url:url})
    })

    r.get('/locate-files/:course/:module', requireServiceRole('instructor','student'), async (req, res) => {
        let {course,module} = req.params;
        return res.status(200).json({files:await contentService.getModuleFiles(course,module)});
    })

     r.get('/locate-file/:id', requireServiceRole('instructor','student'), async (req, res) => {
        let {id} = req.params;
        return res.status(200).json({file:await contentService.findFile(id)});
    })

    r.post('/submission', requireServiceRole('student'),upload.single('content'), async (req, res) => {
        let {assignment,course} = req.body;
        if (!req.file) {
            return res.sendStatus(404);
        }
        console.log(req.body)

        const {url,path,meta} = await contentService.handleContentUpload(course,'submission',null,assignment,req.file,req.headers['x-user-id']);






        return res.status(200).json({url:url,path:path,meta:meta});
    })

        r.post('/course', requireServiceRole('instructor'),upload.single('content'), async (req, res) => {
        let {module,course} = req.body;
        if (!req.file) {
            return res.sendStatus(404);
        }

        const uploadFile = await contentService.handleContentUpload(course,'course',module,null,req.file,req.headers['x-user-id']);

        console.log(uploadFile);





        return res.sendStatus(200);
    })


    return r;
}