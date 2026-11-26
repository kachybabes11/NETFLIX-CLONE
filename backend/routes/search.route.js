import express from "express";
import {
  getSearchHistory,
  removeItemFromSearchHistory,
  searchAll,
  searchMovie,
  searchPerson,
  searchTv
} from "../controllers/search.controller.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = express.Router();

router.get("/", requireAuth, searchAll);
router.get("/all", requireAuth, searchAll);
router.get("/history", requireAuth, getSearchHistory);
router.delete("/history/:id", requireAuth, removeItemFromSearchHistory);
router.get("/person/:query", requireAuth, searchPerson);
router.get("/movie/:query", requireAuth, searchMovie);
router.get("/tv/:query", requireAuth, searchTv);
router.get("/:query", requireAuth, searchAll);

export default router;
