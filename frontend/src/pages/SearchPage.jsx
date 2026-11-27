import { useEffect, useState } from "react";
import axios from "axios";
import {
  CircleAlert,
  Search,
  Tv,
} from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";
import Navbar from "../components/Navbar";

const searchApi = axios.create({
  baseURL: "/api/v1/search",
  withCredentials: true,
});

const categories = [
  { value: "all", label: "All" },
  { value: "movie", label: "Movies" },
  { value: "tv", label: "TV Shows" },
  { value: "person", label: "People" },
];

const imageUrl = (path, mediaType) => {
  if (!path) return null;
  const size = mediaType === "person" ? "w342" : "w500";
  return `https://image.tmdb.org/t/p/${size}${path}`;
};

const titleName = (item) =>
  item.title || item.name || item.original_title || item.original_name || "Untitled";

const SearchPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get("query") || "";
  const [category, setCategory] = useState("all");
  const [searchState, setSearchState] = useState({
    query: "",
    category: "all",
    results: [],
    error: "",
  });

  useEffect(() => {
    if (!query.trim()) return undefined;

    const controller = new AbortController();
    const request =
      category === "all"
        ? searchApi.get("/all", {
            params: { query },
            signal: controller.signal,
          })
        : searchApi.get(`/${category}/${encodeURIComponent(query)}`, {
            signal: controller.signal,
          });

    request
      .then(({ data }) =>
        setSearchState({
          query,
          category,
          results: Array.isArray(data.content) ? data.content : [],
          error: "",
        }),
      )
      .catch((requestError) => {
        if (axios.isCancel(requestError)) return;
        setSearchState({
          query,
          category,
          results: [],
          error:
            requestError.response?.data?.message ||
            "Search is unavailable right now. Please try again.",
        });
      });

    return () => controller.abort();
  }, [category, query]);

  const submitSearch = (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const normalizedQuery = String(formData.get("query") || "").trim();
    if (!normalizedQuery) {
      setSearchParams({});
      return;
    }
    setSearchParams({ query: normalizedQuery });
  };

  const hasSearchState =
    searchState.query === query && searchState.category === category;
  const loading = Boolean(query.trim()) && !hasSearchState;
  const results = hasSearchState ? searchState.results : [];
  const error = hasSearchState ? searchState.error : "";

  return (
    <div className="min-h-screen bg-[#111] px-5 pb-16 pt-24 text-white md:px-10">
      <Navbar />

      <main className="mx-auto max-w-[1500px]">
        <h1 className="mb-2 text-3xl font-bold sm:text-4xl">Search</h1>
        <p className="mb-7 text-sm text-zinc-400 sm:text-base">
          Find movies, TV shows, and people.
        </p>

        <form
          key={query}
          onSubmit={submitSearch}
          className="flex w-full items-center gap-3 rounded-xl border border-white/15 bg-zinc-900/90 p-2 shadow-xl shadow-black/20 transition focus-within:border-white/35 focus-within:ring-4 focus-within:ring-white/5"
        >
          <label htmlFor="title-search" className="sr-only">
            Search movies, TV shows, and people
          </label>
          <Search className="ml-3 shrink-0 text-zinc-400" size={21} />
          <input
            id="title-search"
            name="query"
            type="search"
            defaultValue={query}
            required
            maxLength={100}
            placeholder="Titles, genres, people..."
            className="min-w-0 flex-1 bg-transparent px-1 py-3 text-sm text-white outline-none placeholder:text-zinc-500 sm:text-base"
          />
          <button
            type="submit"
            className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-red-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-red-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:px-6"
          >
            <Search size={17} />
            <span className="hidden sm:inline">Search</span>
          </button>
        </form>

        <div
          className="mt-7 flex flex-wrap gap-2"
          aria-label="Filter search results"
        >
          {categories.map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setCategory(option.value)}
              aria-pressed={category === option.value}
              className={`rounded-full px-4 py-2 text-sm transition ${
                category === option.value
                  ? "bg-red-600 font-semibold text-white"
                  : "border border-white/15 bg-white/5 text-zinc-300 hover:bg-white/10"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <section className="mt-8" aria-live="polite">
          {query && (
            <h2 className="mb-5 text-lg font-semibold text-zinc-200">
              Results for <span className="text-white">“{query}”</span>
            </h2>
          )}

          {!query ? (
            <div className="rounded-lg border border-white/10 bg-white/[0.03] px-5 py-10 text-center text-zinc-400">
              <Tv className="mx-auto mb-3 text-zinc-500" size={28} />
              Search for a movie, TV show, or person to get started.
            </div>
          ) : loading ? (
            <div
              role="status"
              aria-label="Loading search results"
              className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
            >
              {Array.from({ length: 12 }, (_, index) => (
                <div key={index} aria-hidden="true">
                  <div className="aspect-[2/3] animate-pulse rounded-md bg-zinc-800" />
                  <div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-zinc-800" />
                  <div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-zinc-800/70" />
                </div>
              ))}
            </div>
          ) : error ? (
            <p
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200"
            >
              <CircleAlert size={18} /> {error}
            </p>
          ) : results.length ? (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {results.map((item) => {
                const mediaType = item.media_type || category;
                const isWatchable = mediaType === "movie" || mediaType === "tv";
                const image = imageUrl(
                  mediaType === "person"
                    ? item.profile_path
                    : item.poster_path,
                  mediaType,
                );
                const year = (
                  item.release_date ||
                  item.first_air_date ||
                  ""
                ).slice(0, 4);
                const card = (
                  <>
                    <div className="aspect-[2/3] overflow-hidden rounded-md bg-zinc-900">
                      {image ? (
                        <img
                          src={image}
                          alt={titleName(item)}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 p-4 text-center text-sm font-semibold text-zinc-400">
                          {titleName(item)}
                        </div>
                      )}
                    </div>
                    <div className="mt-2">
                      <p className="line-clamp-1 font-semibold">
                        {titleName(item)}
                      </p>
                      <p className="mt-1 text-xs capitalize text-zinc-400">
                        {mediaType === "tv"
                          ? "TV show"
                          : mediaType === "person"
                            ? "Person"
                            : "Movie"}
                        {year && ` · ${year}`}
                      </p>
                    </div>
                  </>
                );

                return isWatchable ? (
                  <Link
                    key={`${mediaType}:${item.id}`}
                    to={`/watch/${item.id}?type=${mediaType}`}
                    state={{
                      title: { ...item, tmdbId: item.id, mediaType },
                      mediaType,
                    }}
                    className="group min-w-0 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-red-500"
                  >
                    {card}
                  </Link>
                ) : (
                  <article
                    key={`${mediaType}:${item.id}`}
                    className="group min-w-0"
                  >
                    {card}
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-lg border border-white/10 bg-white/[0.03] px-5 py-10 text-center text-zinc-400">
              No results found. Try a different search.
            </div>
          )}
        </section>
      </main>
    </div>
  );
};

export default SearchPage;
