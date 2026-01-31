import {ContentService} from "../application/content-service";
import {Router} from "express";
import {requireServiceRole} from "../security/require-role";
import multer from 'multer'

const upload = multer({dest:'uploads/'})

export function contentRouter(contentService: ContentService) {
    const r = Router();
    r.get('/:id', requireServiceRole('instructor','student'), async (req, res) => {
        let {id} = req.params;

        let url = await contentService.getContent(id);

        return res.status(200).send(url)
    })

    r.post('/submission', requireServiceRole('student'),upload.single('content'), async (req, res) => {
        let {assignment,course} = req.body;
        if (!req.file) {
            return res.sendStatus(404);
        }

        const uploadFile = await contentService.handleContentUpload(course,'submission',null,assignment,req.file,req.headers['x-user-id']);

        console.log(uploadFile);





        return res.sendStatus(200);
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