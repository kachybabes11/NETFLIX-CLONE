import { useEffect, useRef, useState } from "react";
import axios from "axios";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  LoaderCircle,
  Play,
  Star,
} from "lucide-react";
import { Link, useLocation, useParams } from "react-router-dom";

const contentApi = axios.create({
  baseURL: "/api/v1/content",
  withCredentials: true,
});

const imageUrl = (path, size = "w500") =>
  path ? `https://image.tmdb.org/t/p/${size}${path}` : null;

const titleName = (title) =>
  title?.title ||
  title?.name ||
  title?.original_title ||
  title?.original_name ||
  "Title details";

const getErrorMessage = (error) =>
  error.response?.data?.message || "This information could not be loaded.";

const RecommendationCard = ({ title, mediaType }) => {
  const [imageFailed, setImageFailed] = useState(false);
  const poster = imageUrl(title.poster_path);
  const displayName = titleName(title);

  return (
    <Link
      to={`/watch/${title.id}?type=${mediaType}`}
      state={{ title, mediaType }}
      className="group w-36 shrink-0 overflow-hidden rounded-md bg-zinc-900 transition hover:scale-105 sm:w-44"
    >
      {poster && !imageFailed ? (
        <img
          src={poster}
          alt={displayName}
          loading="lazy"
          onError={() => setImageFailed(true)}
          className="aspect-[2/3] w-full object-cover"
        />
      ) : (
        <div className="flex aspect-[2/3] items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 p-4 text-center text-sm font-semibold text-zinc-400">
          {displayName}
        </div>
      )}
      <div className="p-3">
        <p className="line-clamp-2 min-h-10 text-sm font-semibold group-hover:text-red-400">
          {displayName}
        </p>
        <p className="mt-1 text-xs capitalize text-zinc-400">
          {mediaType === "tv" ? "TV show" : "Movie"}
        </p>
      </div>
    </Link>
  );
};

const WatchPage = () => {
  const { id } = useParams();
  const location = useLocation();
  const initialTitle = location.state?.title;
  const mediaType =
    location.state?.mediaType || new URLSearchParams(location.search).get("type");
  const resumeFrom = Number(location.state?.resumeFrom) || 0;
  const recommendationsRef = useRef(null);
  const [details, setDetails] = useState(initialTitle || null);
  const [detailsLoading, setDetailsLoading] = useState(true);
  const [detailsError, setDetailsError] = useState("");
  const [video, setVideo] = useState(null);
  const [videoLoading, setVideoLoading] = useState(true);
  const [videoError, setVideoError] = useState("");
  const [recommendations, setRecommendations] = useState([]);
  const [recommendationsLoading, setRecommendationsLoading] = useState(true);
  const [recommendationsError, setRecommendationsError] = useState("");
  const [progressError, setProgressError] = useState("");

  useEffect(() => {
    let cancelled = false;
    const loadDetails = async () => {
      if (!/^\d+$/.test(id || "") || !["movie", "tv"].includes(mediaType)) {
        setDetailsError("This title link is invalid.");
        setDetailsLoading(false);
        return;
      }

      setDetailsLoading(true);
      setDetailsError("");
      setDetails(initialTitle || null);
      try {
        const { data } = await contentApi.get(`/details/${mediaType}/${id}`);
        if (!cancelled) setDetails(data.title);
      } catch (error) {
        if (!cancelled) {
          setDetailsError(getErrorMessage(error));
          if (initialTitle) setDetails(initialTitle);
        }
      } finally {
        if (!cancelled) setDetailsLoading(false);
      }
    };

    loadDetails();
    return () => {
      cancelled = true;
    };
  }, [id, mediaType, initialTitle]);

  useEffect(() => {
    let cancelled = false;
    const loadTrailer = async () => {
      if (!/^\d+$/.test(id || "") || !["movie", "tv"].includes(mediaType)) {
        setVideoError("This title link is invalid.");
        setVideoLoading(false);
        return;
      }

      setVideoLoading(true);
      setVideoError("");
      setVideo(null);
      try {
        const { data } = await contentApi.get(`/videos/${mediaType}/${id}`);
        const trailers = data.results.filter(
          (item) =>
            item.site === "YouTube" &&
            ["Trailer", "Teaser"].includes(item.type) &&
            /^[A-Za-z0-9_-]+$/.test(item.key),
        );
        const selected =
          trailers.find((item) => item.type === "Trailer" && item.official) ||
          trailers.find((item) => item.type === "Trailer") ||
          trailers[0];
        if (!cancelled) setVideo(selected || null);
      } catch (error) {
        if (!cancelled) setVideoError(getErrorMessage(error));
      } finally {
        if (!cancelled) setVideoLoading(false);
      }
    };

    loadTrailer();
    return () => {
      cancelled = true;
    };
  }, [id, mediaType]);

  useEffect(() => {
    let cancelled = false;
    const loadRecommendations = async () => {
      if (!/^\d+$/.test(id || "") || !["movie", "tv"].includes(mediaType)) {
        setRecommendationsError("Recommendations are unavailable for this title.");
        setRecommendationsLoading(false);
        return;
      }

      setRecommendationsLoading(true);
      setRecommendationsError("");
      setRecommendations([]);
      try {
        const { data } = await contentApi.get(
          `/recommendations/${mediaType}/${id}`,
        );
        if (!cancelled) setRecommendations(data.results || []);
      } catch (error) {
        if (!cancelled) {
          setRecommendationsError(getErrorMessage(error));
          setRecommendations([]);
        }
      } finally {
        if (!cancelled) setRecommendationsLoading(false);
      }
    };

    loadRecommendations();
    return () => {
      cancelled = true;
    };
  }, [id, mediaType]);

  useEffect(() => {
    if (!video) return undefined;

    let cancelled = false;
    let player;
    let saveInterval;
    let saving = false;
    let resumeApplied = false;
    const previousReadyCallback = window.onYouTubeIframeAPIReady;

    const saveProgress = async (completed = false) => {
      if (!player || saving) return;
      const duration = Math.floor(player.getDuration());
      const currentTime = Math.floor(player.getCurrentTime());
      if (duration < 1 || (currentTime < 1 && !completed)) return;

      saving = true;
      try {
        await contentApi.post("/continue-watching", {
          tmdbId: Number(id),
          mediaType,
          progressSeconds: completed ? duration : Math.min(currentTime, duration),
          durationSeconds: duration,
        });
        setProgressError("");
      } catch (error) {
        setProgressError(getErrorMessage(error));
      } finally {
        saving = false;
      }
    };

    const initializePlayer = () => {
      if (player || !window.YT?.Player) return;

      player = new window.YT.Player("trailer-player", {
        events: {
          onReady: (event) => {
            player = event.target;
          },
          onStateChange: (event) => {
            player = event.target;
            const playerStates = window.YT.PlayerState;

            if (
              !resumeApplied &&
              resumeFrom > 0 &&
              player.getDuration() > resumeFrom
            ) {
              player.seekTo(resumeFrom, true);
              resumeApplied = true;
            }

            if (event.data === playerStates.PLAYING) {
              if (!saveInterval) {
                void saveProgress();
                saveInterval = window.setInterval(
                  () => void saveProgress(),
                  10000,
                );
              }
            } else {
              window.clearInterval(saveInterval);
              saveInterval = undefined;
              if (event.data === playerStates.ENDED) {
                void saveProgress(true);
              } else if (event.data === playerStates.PAUSED) {
                void saveProgress();
              }
            }
          },
        },
      });
    };

    if (window.YT?.Player) {
      initializePlayer();
    } else {
      window.onYouTubeIframeAPIReady = (...args) => {
        previousReadyCallback?.(...args);
        if (!cancelled) initializePlayer();
      };

      let script = document.getElementById("youtube-iframe-api");
      if (!script) {
        script = document.createElement("script");
        script.id = "youtube-iframe-api";
        script.src = "https://www.youtube.com/iframe_api";
        script.async = true;
        document.head.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      window.clearInterval(saveInterval);
      void saveProgress();
      player?.destroy();
      if (window.onYouTubeIframeAPIReady !== previousReadyCallback) {
        window.onYouTubeIframeAPIReady = previousReadyCallback;
      }
    };
  }, [video, id, mediaType, resumeFrom]);

  const displayTitle = titleName(details || initialTitle);
  const releaseDate = details?.release_date || details?.first_air_date;
  const runtime = details?.runtime || details?.episode_run_time?.[0];
  const runtimeLabel = runtime
    ? `${Math.floor(runtime / 60)}h ${runtime % 60}m`
    : null;
  const backdrop = imageUrl(details?.backdrop_path, "original");

  return (
    <main className="min-h-screen bg-[#111] pb-14 text-white">
      <section className="relative min-h-[420px] overflow-hidden sm:min-h-[500px]">
        {backdrop && (
          <img
            src={backdrop}
            alt=""
            className="absolute inset-0 h-full w-full object-cover object-top"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-r from-black via-black/75 to-black/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#111] via-transparent to-black/40" />

        <div className="relative z-10 mx-auto max-w-[1400px] px-5 pb-12 pt-8 sm:px-10 sm:pt-10">
          <Link
            to="/"
            className="mb-16 inline-flex items-center gap-2 text-sm text-zinc-200 transition hover:text-white"
          >
            <ArrowLeft size={18} /> Back to browse
          </Link>

          <div className="max-w-3xl">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.3em] text-red-500">
              {mediaType === "tv" ? "TV series" : "Movie"}
            </p>
            <h1 className="mb-4 text-4xl font-black leading-tight sm:text-5xl md:text-6xl">
              {displayTitle}
            </h1>
            <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-zinc-200">
              {releaseDate && <span>{releaseDate.slice(0, 4)}</span>}
              {details?.vote_average > 0 && (
                <span className="inline-flex items-center gap-1">
                  <Star size={15} className="fill-yellow-400 text-yellow-400" />
                  {details.vote_average.toFixed(1)} / 10
                </span>
              )}
              {runtimeLabel && <span>{runtimeLabel}</span>}
              {details?.genres?.length > 0 && (
                <span>{details.genres.map((genre) => genre.name).join(" · ")}</span>
              )}
            </div>
            <p className="mb-7 max-w-2xl text-sm leading-6 text-zinc-200 sm:text-base">
              {details?.overview ||
                (detailsLoading
                  ? "Loading title information…"
                  : detailsError || "No description is available for this title.")}
            </p>
            <a
              href="#trailer"
              className="inline-flex items-center gap-2 rounded-md bg-white px-6 py-3 font-bold text-black transition hover:bg-zinc-200"
            >
              <Play size={18} fill="currentColor" />
              Watch Trailer
            </a>
          </div>
        </div>
      </section>

      <section id="trailer" className="scroll-mt-6 px-5 pt-4 sm:px-10">
        <div className="mx-auto max-w-6xl">
          <h2 className="mb-4 text-xl font-bold sm:text-2xl">Official Trailer</h2>
          <div className="aspect-video overflow-hidden rounded-lg bg-zinc-900 shadow-2xl shadow-black/40">
            {videoLoading ? (
              <div className="flex h-full items-center justify-center gap-3 text-zinc-300">
                <LoaderCircle className="animate-spin" size={22} />
                Finding an official trailer…
              </div>
            ) : videoError ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 px-5 text-center text-zinc-300">
                <CircleAlert size={28} />
                <p>{videoError}</p>
              </div>
            ) : video ? (
              <iframe
                id="trailer-player"
                className="h-full w-full"
                src={`https://www.youtube-nocookie.com/embed/${video.key}?enablejsapi=1&rel=0&origin=${encodeURIComponent(window.location.origin)}`}
                title={`${displayTitle} ${video.type.toLowerCase()}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 px-5 text-center text-zinc-300">
                <Play size={28} />
                <p>No official trailer is available for this title.</p>
              </div>
            )}
          </div>
          {progressError && (
            <p className="mt-3 text-sm text-red-400" role="status">
              {progressError}
            </p>
          )}
        </div>
      </section>

      <section className="px-5 pt-10 sm:px-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-zinc-500">
                Because you watched
              </p>
              <h2 className="mt-1 text-xl font-bold sm:text-2xl">You Might Like</h2>
            </div>
          </div>

          {recommendationsLoading ? (
            <div className="flex gap-3 overflow-hidden">
              {Array.from({ length: 5 }, (_, index) => (
                <div
                  key={index}
                  className="aspect-[2/3] w-36 shrink-0 animate-pulse rounded-md bg-zinc-800 sm:w-44"
                />
              ))}
            </div>
          ) : recommendationsError ? (
            <p className="flex items-center gap-2 text-sm text-zinc-400">
              <CircleAlert size={16} /> {recommendationsError}
            </p>
          ) : recommendations.length ? (
            <div className="group/row relative">
              <div
                ref={recommendationsRef}
                className="hide-scrollbar flex gap-3 overflow-x-auto overflow-y-hidden pb-4 pt-1 scroll-smooth"
              >
                {recommendations.map((item) => (
                  <RecommendationCard
                    key={item.id}
                    title={item}
                    mediaType={mediaType}
                  />
                ))}
              </div>
              {recommendations.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      recommendationsRef.current?.scrollBy({
                        left: -recommendationsRef.current.clientWidth * 0.8,
                        behavior: "smooth",
                      })
                    }
                    aria-label="Previous recommendations"
                    className="absolute left-2 top-1/2 z-20 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-black/80 shadow-lg backdrop-blur transition hover:scale-105 hover:bg-black sm:size-12"
                  >
                    <ChevronLeft size={24} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      recommendationsRef.current?.scrollBy({
                        left: recommendationsRef.current.clientWidth * 0.8,
                        behavior: "smooth",
                      })
                    }
                    aria-label="Next recommendations"
                    className="absolute right-2 top-1/2 z-20 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-white/40 bg-black/80 shadow-lg backdrop-blur transition hover:scale-105 hover:bg-black sm:size-12"
                  >
                    <ChevronRight size={24} />
                  </button>
                </>
              )}
            </div>
          ) : (
            <p className="rounded-lg border border-white/10 bg-white/[0.03] px-4 py-5 text-sm text-zinc-400">
              No similar titles are available right now.
            </p>
          )}
        </div>
      </section>
    </main>
  );
};

export default WatchPage;
