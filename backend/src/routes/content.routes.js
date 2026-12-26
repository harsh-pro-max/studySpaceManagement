import express from "express";
import { getPublicContent, getPublicShifts } from "../controllers/content.controller.js";
import { getLeaderboard } from "../controllers/leaderboard.controller.js";

const router = express.Router();

router.get("/", getPublicContent);
router.get("/shifts", getPublicShifts);
router.get("/leaderboard", getLeaderboard);

export default router;