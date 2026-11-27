import { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Play,
  Plus,
} from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import Navbar from "../../components/Navbar";

const contentApi = axios.create({
  baseURL: "/api/v1/content",
  withCredentials: true,
});

const requests = [
  { key: "featured", path: "/popular" },
  { key: "continueWatching", path: "/continue-watching" },
  { key: "trending", path: "/trending" },
  { key: "watchlist", path: "/watchlist" },
  { key: "favorites", path: "/favorites" },
  { key: "randomGenre", path: "/random-genre" },
  { key: "topRated", path: "/top-picks" },
  { key: "tvShows", path: "/tv-shows" },
];

const emptyData = {
  featured: [],
  continueWatching: [],
  trending: [],
  watchlist: [],
  favorites: [],
  topPicks: [],
  randomGenre: [],
  topRated: [],
  tvShows: [],
};

const imageUrl = (path, size = "w500") =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : null;

const normalizeTitles = (titles = [], mediaType) =>
  titles.map((title) => ({
    ...title,
    id: title.id ?? title.tmdbId,
    tmdbId: title.tmdbId ?? title.id,
    mediaType: title.mediaType ?? title.media_type ?? mediaType,
  }));

const getRandomTitles = (titles, limit = 10) => {
  const unique = [
    ...new Map(
      titles.map((title) => [
        `${title.mediaType}:${title.tmdbId}`,
        title,
      ]),
    ).values(),
  ];

  for (let index = unique.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [unique[index], unique[swapIndex]] = [unique[swapIndex], unique[index]];
  }

  return unique.slice(0, limit);
};

const getPersonalizedPicks = async (seeds) => {
  const results = await Promise.allSettled(
    seeds.slice(0, 2).map((seed) =>
      contentApi.get(`/recommendations/${seed.mediaType}/${seed.tmdbId}`),
    ),
  );
  if (
    results.length &&
    results.every((result) => result.status === "rejected")
  ) {
    throw results[0].reason;
  }

  const seen = new Set(
    seeds.map((seed) => `${seed.mediaType}:${seed.tmdbId}`),
  );
  const picks = [];
  results.forEach((result, index) => {
    if (result.status !== "fulfilled") return;
    for (const title of normalizeTitles(
      result.value.data.results,
      seeds[index].mediaType,
    )) {
      const key = `${title.mediaType}:${title.tmdbId}`;
      if (!seen.has(key)) {
        seen.add(key);
        picks.push(title);
      }
    }
  });

  return picks.slice(0, 20);
};

const titleName = (title) =>
  title.title || title.name || title.original_title || title.original_name || "Untitled";

const releaseDate = (title) => title.release_date || title.first_air_date;

const titleYear = (title) => {
  const date = releaseDate(title);
  return date ? date.slice(0, 4) : null;
};

const titleUrl = (title) =>
  `/watch/${title.tmdbId}?type=${encodeURIComponent(title.mediaType)}`;

const responseTitles = (key, response) => {
  switch (key) {
    case "featured":
      return normalizeTitles(response.movies, "movie").slice(0, 3);
    case "continueWatching":
      return normalizeTitles(response.continueWatching);
    case "trending":
      return normalizeTitles(response.results);
    case "watchlist":
      return normalizeTitles(response.watchlist);
    case "favorites":
      return normalizeTitles(response.favorites);
    case "randomGenre":
      return normalizeTitles(response.results, response.genre?.mediaType);
    case "topRated":
      return [
        ...normalizeTitles(response.movies, "movie"),
        ...normalizeTitles(response.tvShows, "tv"),
      ].slice(0, 20);
    case "tvShows":
      return normalizeTitles(response.tvShows, "tv");
    default:
      return [];
  }
};

const errorMessage = (error) =>
  error.response?.data?.message || "This section could not be loaded.";

const Poster = ({ title, className = "" }) => {
  const [failed, setFailed] = useState(false);
  const poster = imageUrl(title.poster_path || title.posterPath);

  if (!poster || failed) {
    return (
      <div
        className={`flex aspect-[2/3] items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 p-4 text-center text-sm font-semibold text-zinc-400 ${className}`}
      >
        {titleName(title)}
      </div>
    );
  }

  return (
    <img
      src={poster}
      alt={titleName(title)}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`aspect-[2/3] w-full bg-zinc-900 object-cover ${className}`}
    />
  );
};

const TitleCard = ({
  title,
  saved,
  pending,
  onToggleWatchlist,
  showProgress = false,
  rank,
}) => {
  const progress = showProgress
    ? Math.min(
        100,
        Math.max(0, (title.progressSeconds / title.durationSeconds) * 100),
      )
    : 0;

  return (
    <article className="group relative w-36 shrink-0 overflow-hidden rounded-md bg-zinc-900 transition duration-200 hover:z-10 hover:scale-105 sm:w-44 lg:w-48">
      <Link
        to={titleUrl(title)}
        state={{
          title,
          mediaType: title.mediaType,
          resumeFrom: showProgress ? title.progressSeconds : 0,
        }}
        aria-label={`Play ${titleName(title)}`}
      >
        <Poster title={title} />
        {rank && (
          <span aria-label={`Trending rank ${rank}`} className="trending-rank">
            {rank}
          </span>
        )}
        {showProgress && (
          <div
            className="absolute inset-x-0 bottom-0 h-1 bg-white/30"
            aria-label={`${Math.round(progress)}% watched`}
          >
            <div
              className="h-full bg-red-600"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/50 to-transparent p-3 pt-10 opacity-100 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100">
          <p className="line-clamp-2 text-sm font-semibold text-white">
            {titleName(title)}
          </p>
          <p className="mt-1 text-xs capitalize text-zinc-300">
            {title.mediaType === "tv" ? "TV show" : "Movie"}
            {titleYear(title) && ` · ${titleYear(title)}`}
          </p>
        </div>
      </Link>
      <button
        type="button"
        disabled={pending}
        onClick={() => onToggleWatchlist(title)}
        aria-label={`${saved ? "Remove" : "Add"} ${titleName(title)} ${saved ? "from" : "to"} My List`}
        title={saved ? "Remove from My List" : "Add to My List"}
        className="absolute right-2 top-2 grid size-8 place-items-center rounded-full border border-white/50 bg-black/70 text-white transition hover:bg-white hover:text-black disabled:opacity-50"
      >
        {saved ? <Check size={17} /> : <Plus size={17} />}
      </button>
      <Link
        to={titleUrl(title)}
        state={{
          title,
          mediaType: title.mediaType,
          resumeFrom: showProgress ? title.progressSeconds : 0,
        }}
        className="absolute left-2 top-2 grid size-8 place-items-center rounded-full bg-white text-black transition hover:bg-zinc-200"
        aria-label={`Play ${titleName(title)}`}
        title="Play trailer"
      >
        <Play size={15} fill="currentColor" />
      </Link>
    </article>
  );
};

const ContentRow = ({
  id,
  title,
  items,
  loading,
  error,
  emptyMessage,
  savedIds,
  pendingId,
  onToggleWatchlist,
  showProgress = false,
  showControls = true,
  ranked = false,
}) => {
  const rowRef = useRef(null);

  if (!loading && !error && !items.length && !emptyMessage) return null;

  return (
    <section id={id} className="scroll-mt-24 px-5 pb-9 md:px-10">
      <div className="mx-auto max-w-[1500px]">
        <div className="mb-4">
          <h2 className="text-xl font-bold text-white sm:text-2xl">{title}</h2>
        </div>
        {error ? (
          <p className="flex items-center gap-2 text-sm text-zinc-400">
            <CircleAlert size={16} /> {error}
          </p>
        ) : loading ? (
          <div className="flex gap-3 overflow-hidden">
            {Array.from({ length: 6 }, (_, index) => (
              <div
                key={index}
                className="aspect-[2/3] w-36 shrink-0 animate-pulse rounded-md bg-zinc-800 sm:w-44 lg:w-48"
              />
            ))}
          </div>
        ) : items.length ? (
          <div className="group/row relative">
            <div
              ref={rowRef}
              className={`flex gap-3 overflow-x-auto overflow-y-hidden pb-4 pt-1 ${
                showControls ? "hide-scrollbar scroll-smooth" : "[scrollbar-width:thin] [scrollbar-color:#52525b_transparent]"
              }`}
            >
              {items.map((item, index) => {
                const key = `${item.mediaType}:${item.tmdbId}`;
                return (
                  <TitleCard
                    key={key}
                    title={item}
                    saved={savedIds.has(key)}
                    pending={pendingId === key}
                    onToggleWatchlist={onToggleWatchlist}
                    showProgress={showProgress}
                    rank={ranked ? index + 1 : undefined}
                  />
                );
              })}
            </div>
            {showControls && items.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    rowRef.current?.scrollBy({
                      left: -rowRef.current.clientWidth * 0.8,
                      behavior: "smooth",
                    })
                  }
                  aria-label={`Previous ${title} titles`}
                  className="absolute left-2 top-1/2 z-20 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-black/80 text-white shadow-lg backdrop-blur transition hover:scale-105 hover:bg-black sm:size-12"
                >
                  <ChevronLeft size={24} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    rowRef.current?.scrollBy({
                      left: rowRef.current.clientWidth * 0.8,
                      behavior: "smooth",
                    })
                  }
                  aria-label={`Next ${title} titles`}
                  className="absolute right-2 top-1/2 z-20 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-black/80 text-white shadow-lg backdrop-blur transition hover:scale-105 hover:bg-black sm:size-12"
                >
                  <ChevronRight size={24} />
                </button>
              </>
            )}
          </div>
        ) : (
          <p className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-5 text-sm text-zinc-400">
            {emptyMessage}
          </p>
        )}
      </div>
    </section>
  );
};

const HomeScreen = () => {
  const [data, setData] = useState(emptyData);
  const [randomGenre, setRandomGenre] = useState(null);
  const [loading, setLoading] = useState(
    Object.fromEntries(
      [...requests, { key: "topPicks" }].map(({ key }) => [key, true]),
    ),
  );
  const [errors, setErrors] = useState({});
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [pendingId, setPendingId] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const loadSections = async () => {
      const results = await Promise.allSettled(
        requests.map(({ path }) => contentApi.get(path)),
      );
      if (cancelled) return;

      const nextData = {};
      const nextErrors = {};
      let nextRandomGenre = null;
      results.forEach((result, index) => {
        const { key } = requests[index];
        if (result.status === "fulfilled") {
          nextData[key] = responseTitles(key, result.value.data);
          if (key === "randomGenre") {
            nextRandomGenre = result.value.data.genre;
          }
        } else {
          nextData[key] = [];
          nextErrors[key] = errorMessage(result.reason);
        }
      });

      const seeds = (
        nextData.favorites?.length
          ? nextData.favorites
          : nextData.watchlist?.length
            ? nextData.watchlist
            : nextData.continueWatching
      ).slice(0, 2);

      if (seeds.length) {
        try {
          nextData.topPicks = await getPersonalizedPicks(seeds);
        } catch (error) {
          nextData.topPicks = [];
          nextErrors.topPicks = errorMessage(error);
        }
        if (cancelled) return;
      } else {
        nextData.topPicks = getRandomTitles([
          ...nextData.trending,
          ...nextData.topRated,
          ...nextData.randomGenre,
          ...nextData.tvShows,
          ...nextData.featured,
        ]);
      }

      setData((current) => ({ ...current, ...nextData }));
      setRandomGenre(nextRandomGenre);
      setErrors(nextErrors);
      setLoading(
        Object.fromEntries(
          [...requests, { key: "topPicks" }].map(({ key }) => [key, false]),
        ),
      );
      if (Object.keys(nextErrors).length) {
        toast.error("Some home sections could not be loaded.");
      }
    };

    loadSections();
    return () => {
      cancelled = true;
    };
  }, []);

  const featured = data.featured;
  const activeFeatured = featured[carouselIndex];

  useEffect(() => {
    if (featured.length < 2) return undefined;
    const interval = window.setInterval(() => {
      setCarouselIndex((index) => (index + 1) % featured.length);
    }, 7000);
    return () => window.clearInterval(interval);
  }, [featured.length]);

  const savedIds = useMemo(
    () =>
      new Set(
        data.watchlist.map((title) => `${title.mediaType}:${title.tmdbId}`),
      ),
    [data.watchlist],
  );

  const toggleWatchlist = async (title) => {
    const key = `${title.mediaType}:${title.tmdbId}`;
    setPendingId(key);
    try {
      if (savedIds.has(key)) {
        await contentApi.delete(
          `/watchlist/${title.mediaType}/${title.tmdbId}`,
        );
        const nextWatchlist = data.watchlist.filter(
          (item) => `${item.mediaType}:${item.tmdbId}` !== key,
        );
        setData((current) => ({
          ...current,
          watchlist: nextWatchlist,
        }));
        toast.success("Removed from My List.");

        try {
          const seeds = (
            data.favorites.length
              ? data.favorites
              : nextWatchlist.length
                ? nextWatchlist
                : data.continueWatching
          ).slice(0, 2);
          const picks = seeds.length
            ? await getPersonalizedPicks(seeds)
            : getRandomTitles([
                ...data.trending,
                ...data.topRated,
                ...data.randomGenre,
                ...data.tvShows,
                ...data.featured,
              ]);
          setData((current) => ({ ...current, topPicks: picks }));
          setErrors((current) => ({ ...current, topPicks: undefined }));
        } catch (error) {
          setErrors((current) => ({
            ...current,
            topPicks: errorMessage(error),
          }));
          toast.error("Removed from My List, but your picks could not be updated.");
        }
      } else {
        await contentApi.post("/watchlist", {
          tmdbId: title.tmdbId,
          mediaType: title.mediaType,
        });
        const nextWatchlist = [title, ...data.watchlist];
        setData((current) => ({
          ...current,
          watchlist: nextWatchlist,
        }));
        toast.success("Added to My List.");

        const seeds = (
          data.favorites.length ? data.favorites : nextWatchlist
        ).slice(0, 2);
        try {
          const picks = await getPersonalizedPicks(seeds);
          setData((current) => ({ ...current, topPicks: picks }));
          setErrors((current) => ({ ...current, topPicks: undefined }));
        } catch (error) {
          setErrors((current) => ({
            ...current,
            topPicks: errorMessage(error),
          }));
          toast.error("Saved to My List, but your picks could not be updated.");
        }
      }
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setPendingId(null);
    }
  };

  const trending = data.trending.slice(0, 10);
  const topPicks = data.topPicks.slice(0, 10);
  const topRated = data.topRated.slice(0, 10);
  const genreTitles = data.randomGenre.slice(0, 10);
  const tvShows = data.tvShows.slice(0, 10);

  return (
    <div className="min-h-screen bg-[#111] pb-10 text-white">
      <Navbar />

      <main>
        <section className="relative flex min-h-[620px] items-end overflow-hidden pb-16 pt-32 sm:min-h-[700px] md:min-h-[760px] md:pb-24">
          {activeFeatured?.backdrop_path && (
            <img
              src={imageUrl(activeFeatured.backdrop_path, "original")}
              alt=""
              fetchPriority="high"
              className="absolute inset-0 h-full w-full object-cover object-top"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-r from-black via-black/65 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#111] via-transparent to-black/20" />

          <div className="relative z-10 mx-auto w-full max-w-[1500px] px-5 md:px-10">
            {activeFeatured ? (
              <div className="max-w-2xl">
                <h1 className="mb-4 text-4xl font-black leading-tight sm:text-5xl md:text-7xl">
                  {titleName(activeFeatured)}
                </h1>
                <p className="mb-7 line-clamp-4 max-w-xl text-sm leading-6 text-zinc-200 sm:text-base">
                  {activeFeatured.overview || "Discover this featured title."}
                </p>
                <div className="mb-10 flex flex-wrap items-center gap-3">
                  <Link
                    to={titleUrl(activeFeatured)}
                    state={{
                      title: activeFeatured,
                      mediaType: activeFeatured.mediaType,
                    }}
                    className="inline-flex items-center gap-2 rounded-md bg-white px-6 py-3 font-bold text-black transition hover:bg-zinc-200"
                  >
                    <Play size={19} fill="currentColor" /> Play
                  </Link>
                  <button
                    type="button"
                    disabled={
                      pendingId ===
                      `${activeFeatured.mediaType}:${activeFeatured.tmdbId}`
                    }
                    onClick={() => toggleWatchlist(activeFeatured)}
                    className="inline-flex items-center gap-2 rounded-md bg-zinc-600/80 px-6 py-3 font-bold text-white transition hover:bg-zinc-500 disabled:opacity-50"
                  >
                    {savedIds.has(
                      `${activeFeatured.mediaType}:${activeFeatured.tmdbId}`,
                    ) ? (
                      <Check size={19} />
                    ) : (
                      <Plus size={19} />
                    )}
                    {savedIds.has(
                      `${activeFeatured.mediaType}:${activeFeatured.tmdbId}`,
                    )
                      ? "In My List"
                      : "My List"}
                  </button>
                </div>
                {featured.length > 1 && (
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() =>
                        setCarouselIndex(
                          (index) => (index - 1 + featured.length) % featured.length,
                        )
                      }
                      className="grid size-9 place-items-center rounded-full border border-white/40 bg-black/30 transition hover:bg-white/20"
                      aria-label="Previous featured movie"
                    >
                      <ChevronLeft size={20} />
                    </button>
                    <div className="flex gap-2" aria-label="Featured movie slides">
                      {featured.map((movie, index) => (
                        <button
                          key={movie.tmdbId}
                          type="button"
                          aria-label={`Show ${titleName(movie)}`}
                          aria-current={index === carouselIndex ? "true" : undefined}
                          onClick={() => setCarouselIndex(index)}
                          className={`h-1.5 rounded-full transition-all ${
                            index === carouselIndex
                              ? "w-8 bg-red-500"
                              : "w-3 bg-white/50 hover:bg-white"
                          }`}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setCarouselIndex((index) => (index + 1) % featured.length)
                      }
                      className="grid size-9 place-items-center rounded-full border border-white/40 bg-black/30 transition hover:bg-white/20"
                      aria-label="Next featured movie"
                    >
                      <ChevronRight size={20} />
                    </button>
                  </div>
                )}
              </div>
            ) : loading.featured ? (
              <p className="text-sm text-zinc-300">Loading featured movies…</p>
            ) : (
              <p className="text-sm text-zinc-300">
                {errors.featured || "Featured movies are not available right now."}
              </p>
            )}
          </div>
        </section>

        {data.continueWatching.length > 0 && (
          <ContentRow
            title="Continue Watching"
            items={data.continueWatching}
            loading={false}
            error={errors.continueWatching}
            savedIds={savedIds}
            pendingId={pendingId}
            onToggleWatchlist={toggleWatchlist}
            showProgress
          />
        )}

        <ContentRow
          title="Trending Now"
          items={trending}
          loading={loading.trending}
          error={errors.trending}
          emptyMessage="No trending titles are available right now."
          showControls
          ranked
          savedIds={savedIds}
          pendingId={pendingId}
          onToggleWatchlist={toggleWatchlist}
        />
        <ContentRow
          id="my-list"
          title="My List"
          items={data.watchlist}
          loading={loading.watchlist}
          error={errors.watchlist}
          emptyMessage="Your list is empty. Add a movie or show to find it here."
          savedIds={savedIds}
          pendingId={pendingId}
          onToggleWatchlist={toggleWatchlist}
        />
        <ContentRow
          title="Top Picks for You"
          items={topPicks}
          loading={loading.topPicks}
          error={errors.topPicks}
          emptyMessage="No titles are available right now."
          savedIds={savedIds}
          pendingId={pendingId}
          onToggleWatchlist={toggleWatchlist}
        />
        <ContentRow
          title={randomGenre?.name ? `${randomGenre.name} Picks` : "A Genre for You"}
          items={genreTitles}
          loading={loading.randomGenre}
          error={errors.randomGenre}
          emptyMessage="No titles were found for this genre."
          savedIds={savedIds}
          pendingId={pendingId}
          onToggleWatchlist={toggleWatchlist}
        />
        <ContentRow
          title="Top Rated"
          items={topRated}
          loading={loading.topRated}
          error={errors.topRated}
          emptyMessage="No top-rated titles are available right now."
          savedIds={savedIds}
          pendingId={pendingId}
          onToggleWatchlist={toggleWatchlist}
        />
        <ContentRow
          id="tv-shows"
          title="TV Shows"
          items={tvShows}
          loading={loading.tvShows}
          error={errors.tvShows}
          emptyMessage="No TV shows are available right now."
          savedIds={savedIds}
          pendingId={pendingId}
          onToggleWatchlist={toggleWatchlist}
        />
      </main>
    </div>
  );
};

export default HomeScreen;
