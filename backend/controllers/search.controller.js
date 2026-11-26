import User from "../models/user.model.js";
import { fetchFromTMDB } from "../services/tmdb.service.js";

const getQuery = (req) => {
  const query = req.query.query ?? req.params.query;
  if (typeof query !== "string") return null;

  const normalizedQuery = query.trim();
  return normalizedQuery.length > 0 && normalizedQuery.length <= 100
    ? normalizedQuery
    : null;
};

const getSearchPath = (searchType, query) => {
  const params = new URLSearchParams({
    query,
    include_adult: "false",
    language: "en-US",
    page: "1"
  });
  return `/search/${searchType}?${params}`;
};

const saveSearchResult = async (userId, result, fallbackType) => {
  if (!result) return;

  const title = result.title ?? result.name;
  if (!title || !result.id) return;

  await User.findByIdAndUpdate(userId, {
    $push: {
      searchHistory: {
        $each: [{
          id: result.id,
          image: result.poster_path ?? result.profile_path ?? null,
          title,
          searchType: result.media_type ?? fallbackType,
          createdAt: new Date()
        }],
        $slice: -20
      }
    }
  });
};

const executeSearch = async (req, res, searchType) => {
  const query = getQuery(req);
  if (!query) {
    return res.status(400).json({
      success: false,
      message: "Provide a search query between 1 and 100 characters."
    });
  }

  const response = await fetchFromTMDB(getSearchPath(searchType, query));
  await saveSearchResult(req.user._id, response.results[0], searchType);
  return res.status(200).json({
    success: true,
    query,
    content: response.results
  });
};

export async function searchAll(req, res, next) {
  try {
    return await executeSearch(req, res, "multi");
  } catch (error) {
    return next(error);
  }
}

export async function searchPerson(req, res, next) {
  try {
    return await executeSearch(req, res, "person");
  } catch (error) {
    return next(error);
  }
}

export async function searchMovie(req, res, next) {
  try {
    return await executeSearch(req, res, "movie");
  } catch (error) {
    return next(error);
  }
}

export async function searchTv(req, res, next) {
  try {
    return await executeSearch(req, res, "tv");
  } catch (error) {
    return next(error);
  }
}

export async function getSearchHistory(req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      content: req.user.searchHistory
    });
  } catch (error) {
    return next(error);
  }
}

export async function removeItemFromSearchHistory(req, res, next) {
  try {
    if (!/^\d+$/.test(req.params.id)) {
      return res.status(400).json({ success: false, message: "A valid search item id is required." });
    }

    await User.findByIdAndUpdate(req.user._id, {
      $pull: { searchHistory: { id: Number(req.params.id) } }
    });
    return res.status(200).json({
      success: true,
      message: "Item removed from search history."
    });
  } catch (error) {
    return next(error);
  }
}
