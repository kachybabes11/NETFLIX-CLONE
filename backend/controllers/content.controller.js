import { fetchFromTMDB } from "../services/tmdb.service.js";

const MEDIA_TYPES = new Set(["movie", "tv"]);
const TMDB_IMAGE_BASE_URL = "https://image.tmdb.org/t/p";
const isValidId = (id) => /^\d+$/.test(String(id)) && Number(id) > 0;

const getListQuery = (req) => {
  const language = req.query.language ?? "en-US";
  const page = req.query.page === undefined ? 1 : Number(req.query.page);
  if (
    typeof language !== "string" ||
    !/^[a-z]{2}-[A-Z]{2}$/.test(language) ||
    !Number.isInteger(page) ||
    page < 1 ||
    page > 500
  ) {
    return null;
  }
  return { language, page };
};

const getSavedTitles = async (user, listName) =>
  Promise.all(user[listName].map(async (savedTitle) => {
    const title = await fetchFromTMDB(
      `/${savedTitle.mediaType}/${savedTitle.tmdbId}`
    );
    return {
      ...title,
      tmdbId: savedTitle.tmdbId,
      mediaType: savedTitle.mediaType,
      addedAt: savedTitle.addedAt
    };
  }));

const addTitleReference = async (req, res, listName) => {
  const { mediaType, tmdbId } = req.body ?? {};
  if (!MEDIA_TYPES.has(mediaType) || !isValidId(tmdbId)) {
    return res.status(400).json({
      success: false,
      message: "Provide a valid tmdbId and mediaType (movie or tv)."
    });
  }

  const id = Number(tmdbId);
  const list = req.user[listName];
  const exists = list.some(
    (item) => item.tmdbId === id && item.mediaType === mediaType
  );
  if (!exists) {
    list.push({ tmdbId: id, mediaType });
    await req.user.save();
  }

  return res.status(exists ? 200 : 201).json({
    success: true,
    [listName]: list
  });
};

const removeTitleReference = async (req, res, listName) => {
  const { mediaType, tmdbId } = req.params;
  if (!MEDIA_TYPES.has(mediaType) || !isValidId(tmdbId)) {
    return res.status(400).json({
      success: false,
      message: "Provide a valid tmdbId and mediaType (movie or tv)."
    });
  }

  const id = Number(tmdbId);
  const list = req.user[listName];
  const index = list.findIndex(
    (item) => item.tmdbId === id && item.mediaType === mediaType
  );
  if (index === -1) {
    return res.status(404).json({ success: false, message: "Title not found." });
  }

  list.splice(index, 1);
  await req.user.save();
  return res.status(200).json({ success: true, [listName]: list });
};

export async function getPopular(req, res, next) {
  try {
    const params = getListQuery(req);
    if (!params) {
      return res.status(400).json({
        success: false,
        message: "language must look like en-US and page must be an integer from 1 to 500."
      });
    }
    const query = new URLSearchParams({
      language: params.language,
      page: String(params.page)
    });
    const [movies, tvShows] = await Promise.all([
      fetchFromTMDB(`/movie/popular?${query}`),
      fetchFromTMDB(`/tv/popular?${query}`)
    ]);
    return res.status(200).json({
      success: true,
      movies: movies.results,
      tvShows: tvShows.results
    });
  } catch (error) {
    return next(error);
  }
}

export async function getTrending(req, res, next) {
  try {
    const params = getListQuery(req);
    if (!params) {
      return res.status(400).json({
        success: false,
        message: "language must look like en-US and page must be an integer from 1 to 500."
      });
    }
    const trending = await fetchFromTMDB(
      `/trending/all/day?language=${encodeURIComponent(params.language)}`
    );
    return res.status(200).json({ success: true, results: trending.results });
  } catch (error) {
    return next(error);
  }
}

export async function getRandomGenre(req, res, next) {
  try {
    const [movieGenres, tvGenres] = await Promise.all([
      fetchFromTMDB("/genre/movie/list?language=en-US"),
      fetchFromTMDB("/genre/tv/list?language=en-US")
    ]);
    const genres = [
      ...movieGenres.genres.map((genre) => ({ ...genre, mediaType: "movie" })),
      ...tvGenres.genres.map((genre) => ({ ...genre, mediaType: "tv" }))
    ];

    if (!genres.length) {
      return res.status(502).json({
        success: false,
        message: "No genres were returned by TMDB."
      });
    }

    const genre = genres[Math.floor(Math.random() * genres.length)];
    const query = new URLSearchParams({
      include_adult: "false",
      language: "en-US",
      page: "1",
      sort_by: "popularity.desc",
      with_genres: String(genre.id)
    });
    const titles = await fetchFromTMDB(
      `/discover/${genre.mediaType}?${query}`
    );

    return res.status(200).json({
      success: true,
      genre: {
        id: genre.id,
        name: genre.name,
        mediaType: genre.mediaType
      },
      results: titles.results
    });
  } catch (error) {
    return next(error);
  }
}

export async function getTopPicks(req, res, next) {
  try {
    const params = getListQuery(req);
    if (!params) {
      return res.status(400).json({
        success: false,
        message: "language must look like en-US and page must be an integer from 1 to 500."
      });
    }
    const query = new URLSearchParams({
      language: params.language,
      page: String(params.page)
    });
    const [movies, tvShows] = await Promise.all([
      fetchFromTMDB(`/movie/top_rated?${query}`),
      fetchFromTMDB(`/tv/top_rated?${query}`)
    ]);
    return res.status(200).json({
      success: true,
      movies: movies.results,
      tvShows: tvShows.results
    });
  } catch (error) {
    return next(error);
  }
}

export async function getTVShows(req, res, next) {
  try {
    const params = getListQuery(req);
    if (!params) {
      return res.status(400).json({
        success: false,
        message: "language must look like en-US and page must be an integer from 1 to 500."
      });
    }
    const query = new URLSearchParams({
      include_adult: "false",
      include_null_first_air_dates: "false",
      language: params.language,
      page: String(params.page),
      sort_by: "popularity.desc"
    });
    const tvShows = await fetchFromTMDB(`/discover/tv?${query}`);
    return res.status(200).json({
      success: true,
      tvShows: tvShows.results,
      page: tvShows.page,
      totalPages: tvShows.total_pages
    });
  } catch (error) {
    return next(error);
  }
}

export async function getListDetails(req, res, next) {
  try {
    const { listId } = req.params;
    const params = getListQuery(req);
    if (!isValidId(listId) || !params) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid listId, language, and page from 1 to 500."
      });
    }

    const query = new URLSearchParams({
      language: params.language,
      page: String(params.page)
    });
    const list = await fetchFromTMDB(`/list/${Number(listId)}?${query}`);
    return res.status(200).json({ success: true, list });
  } catch (error) {
    return next(error);
  }
}

export async function getRecommendations(req, res, next) {
  try {
    const { mediaType, tmdbId } = req.params;
    if (!MEDIA_TYPES.has(mediaType) || !isValidId(tmdbId)) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid tmdbId and mediaType (movie or tv)."
      });
    }
    const recommendations = await fetchFromTMDB(
      `/${mediaType}/${Number(tmdbId)}/similar?language=en-US&page=1`
    );
    return res.status(200).json({
      success: true,
      results: recommendations.results
    });
  } catch (error) {
    return next(error);
  }
}

export async function getTitleDetails(req, res, next) {
  try {
    const { mediaType, tmdbId } = req.params;
    if (!MEDIA_TYPES.has(mediaType) || !isValidId(tmdbId)) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid tmdbId and mediaType (movie or tv)."
      });
    }

    const title = await fetchFromTMDB(
      `/${mediaType}/${Number(tmdbId)}?language=en-US`
    );
    return res.status(200).json({ success: true, title });
  } catch (error) {
    return next(error);
  }
}

export async function getTitleThumbnails(req, res, next) {
  try {
    const { mediaType, tmdbId } = req.params;
    if (!MEDIA_TYPES.has(mediaType) || !isValidId(tmdbId)) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid tmdbId and mediaType (movie or tv)."
      });
    }

    const images = await fetchFromTMDB(
      `/${mediaType}/${Number(tmdbId)}/images?include_image_language=en,null`
    );
    const toThumbnail = (image, size) => ({
      ...image,
      thumbnailUrl: `${TMDB_IMAGE_BASE_URL}/${size}${image.file_path}`,
      originalUrl: `${TMDB_IMAGE_BASE_URL}/original${image.file_path}`
    });

    return res.status(200).json({
      success: true,
      tmdbId: Number(tmdbId),
      mediaType,
      posters: images.posters.map((image) => toThumbnail(image, "w500")),
      backdrops: images.backdrops.map((image) => toThumbnail(image, "w780")),
      logos: images.logos.map((image) => toThumbnail(image, "w500"))
    });
  } catch (error) {
    return next(error);
  }
}

export async function getTitleVideos(req, res, next) {
  try {
    const { mediaType, tmdbId } = req.params;
    if (!MEDIA_TYPES.has(mediaType) || !isValidId(tmdbId)) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid tmdbId and mediaType (movie or tv)."
      });
    }

    const videos = await fetchFromTMDB(
      `/${mediaType}/${Number(tmdbId)}/videos?language=en-US`
    );
    return res.status(200).json({
      success: true,
      results: videos.results
    });
  } catch (error) {
    return next(error);
  }
}

export async function getWatchlist(req, res, next) {
  try {
    const watchlist = await getSavedTitles(req.user, "watchlist");
    return res.status(200).json({ success: true, watchlist });
  } catch (error) {
    return next(error);
  }
}

export async function addToWatchlist(req, res, next) {
  try {
    return await addTitleReference(req, res, "watchlist");
  } catch (error) {
    return next(error);
  }
}

export async function removeFromWatchlist(req, res, next) {
  try {
    return await removeTitleReference(req, res, "watchlist");
  } catch (error) {
    return next(error);
  }
}

export async function getFavorites(req, res, next) {
  try {
    const favorites = await getSavedTitles(req.user, "favorites");
    return res.status(200).json({ success: true, favorites });
  } catch (error) {
    return next(error);
  }
}

export async function addToFavorites(req, res, next) {
  try {
    return await addTitleReference(req, res, "favorites");
  } catch (error) {
    return next(error);
  }
}

export async function removeFromFavorites(req, res, next) {
  try {
    return await removeTitleReference(req, res, "favorites");
  } catch (error) {
    return next(error);
  }
}

export async function getContinueWatching(req, res, next) {
  try {
    const continueWatching = await Promise.all(
      req.user.continueWatching.map(async (entry) => {
        const title = await fetchFromTMDB(`/${entry.mediaType}/${entry.tmdbId}`);
        return {
          ...title,
          tmdbId: entry.tmdbId,
          mediaType: entry.mediaType,
          progressSeconds: entry.progressSeconds,
          durationSeconds: entry.durationSeconds,
          lastPlayedAt: entry.lastPlayedAt
        };
      })
    );
    return res.status(200).json({ success: true, continueWatching });
  } catch (error) {
    return next(error);
  }
}

export async function updateContinueWatching(req, res, next) {
  try {
    const { tmdbId, mediaType, progressSeconds, durationSeconds } = req.body ?? {};
    if (
      !MEDIA_TYPES.has(mediaType) ||
      !isValidId(tmdbId) ||
      typeof progressSeconds !== "number" ||
      !Number.isFinite(progressSeconds) ||
      typeof durationSeconds !== "number" ||
      !Number.isFinite(durationSeconds) ||
      progressSeconds < 0 ||
      durationSeconds <= 0 ||
      progressSeconds > durationSeconds
    ) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid tmdbId, mediaType, progressSeconds, and durationSeconds."
      });
    }

    const id = Number(tmdbId);
    const list = req.user.continueWatching;
    const index = list.findIndex(
      (entry) => entry.tmdbId === id && entry.mediaType === mediaType
    );

    if (progressSeconds >= durationSeconds) {
      if (index !== -1) list.splice(index, 1);
      if (index !== -1) await req.user.save();
      return res.status(200).json({ success: true, completed: true });
    }

    const progress = {
      tmdbId: id,
      mediaType,
      progressSeconds,
      durationSeconds,
      lastPlayedAt: new Date()
    };
    if (index === -1) {
      list.push(progress);
    } else {
      Object.assign(list[index], progress);
    }

    list.sort((a, b) => b.lastPlayedAt - a.lastPlayedAt);
    if (list.length > 20) list.splice(20);
    await req.user.save();
    return res.status(200).json({
      success: true,
      continueWatching: list
    });
  } catch (error) {
    return next(error);
  }
}

export async function removeFromContinueWatching(req, res, next) {
  try {
    const { mediaType, tmdbId } = req.params;
    if (!MEDIA_TYPES.has(mediaType) || !isValidId(tmdbId)) {
      return res.status(400).json({
        success: false,
        message: "Provide a valid tmdbId and mediaType (movie or tv)."
      });
    }
    const list = req.user.continueWatching;
    const index = list.findIndex(
      (entry) => entry.tmdbId === Number(tmdbId) && entry.mediaType === mediaType
    );
    if (index === -1) {
      return res.status(404).json({ success: false, message: "Title not found." });
    }
    list.splice(index, 1);
    await req.user.save();
    return res.status(200).json({ success: true, continueWatching: list });
  } catch (error) {
    return next(error);
  }
}
