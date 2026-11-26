import axios from "axios";
import "dotenv/config";

const TMDB_API_URL = "https://api.themoviedb.org/3";

export class TMDBRequestError extends Error {
  constructor(cause) {
    super("TMDB request failed.", { cause });
    this.name = "TMDBRequestError";
    this.status = 502;
  }
}

export const fetchFromTMDB = async (path) => {
  const token = process.env.TMDB_API_READ_TOKEN;
  if (!token) {
    throw new Error("TMDB_API_READ_TOKEN is not configured.");
  }

  try {
    const response = await axios.get(`${TMDB_API_URL}${path}`, {
      headers: {
        accept: "application/json",
        Authorization: `Bearer ${token}`
      }
    });
    return response.data;
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new TMDBRequestError(error);
    }
    throw error;
  }
};