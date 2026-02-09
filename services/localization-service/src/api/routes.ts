import type {LocalizationService} from "../application/localization-service.js";
import {Router} from "express";

export function localizationRouter(loc: LocalizationService) {
    const r = Router();

    r.get('/', (req, res) => {
        return res.sendStatus(200);
    })

    return r;
}