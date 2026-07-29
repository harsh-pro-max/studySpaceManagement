import express from "express";
import { getPublicContent } from "../controllers/content.controller.js";
import { getLeaderboard } from "../controllers/leaderboard.controller.js";

const router = express.Router();

router.get("/", getPublicContent);
router.get("/leaderboard", getLeaderboard);

export default router;