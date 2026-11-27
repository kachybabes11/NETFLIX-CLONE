import express from "express";
import {
  addToFavorites,
  addToWatchlist,
  getContinueWatching,
  getFavorites,
  getListDetails,
  getPopular,
  getRecommendations,
  getRandomGenre,
  getTopPicks,
  getTrending,
  getTitleDetails,
  getTitleThumbnails,
  getTitleVideos,
  getTVShows,
  getWatchlist,
  removeFromContinueWatching,
  removeFromFavorites,
  removeFromWatchlist,
  updateContinueWatching
} from "../controllers/content.controller.js";
import { requireAuth } from "../middleware/requireAuth.js";

const router = express.Router();

router.get("/popular", getPopular);
router.get("/trending", getTrending);
router.get("/random-genre", requireAuth, getRandomGenre);
router.get("/tv-shows", getTVShows);
router.get("/list/:listId", getListDetails);
router.get("/thumbnails/:mediaType/:tmdbId", getTitleThumbnails);

router.get("/top-picks", requireAuth, getTopPicks);
router.get("/recommendations/:mediaType/:tmdbId", requireAuth, getRecommendations);
router.get("/details/:mediaType/:tmdbId", requireAuth, getTitleDetails);
router.get("/videos/:mediaType/:tmdbId", requireAuth, getTitleVideos);

router.get("/watchlist", requireAuth, getWatchlist);
router.post("/watchlist", requireAuth, addToWatchlist);
router.delete("/watchlist/:mediaType/:tmdbId", requireAuth, removeFromWatchlist);

router.get("/favorites", requireAuth, getFavorites);
router.post("/favorites", requireAuth, addToFavorites);
router.delete("/favorites/:mediaType/:tmdbId", requireAuth, removeFromFavorites);

router.get("/continue-watching", requireAuth, getContinueWatching);
router.post("/continue-watching", requireAuth, updateContinueWatching);
router.delete(
  "/continue-watching/:mediaType/:tmdbId",
  requireAuth,
  removeFromContinueWatching
);

export default router;
