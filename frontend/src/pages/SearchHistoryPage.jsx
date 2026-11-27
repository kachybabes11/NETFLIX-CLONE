import { useEffect, useState } from "react";
import axios from "axios";
import {
  CircleAlert,
  Clock3,
  LoaderCircle,
  Search,
  Trash2,
} from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import Navbar from "../components/Navbar";

const searchApi = axios.create({
  baseURL: "/api/v1/search",
  withCredentials: true,
});

const imageUrl = (path) =>
  path ? `https://image.tmdb.org/t/p/w185${path}` : null;

const displayType = (type) => {
  if (type === "tv") return "TV show";
  if (type === "person") return "Person";
  return "Movie";
};

const SearchHistoryPage = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pendingId, setPendingId] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    searchApi
      .get("/history", { signal: controller.signal })
      .then(({ data }) => {
        setHistory(Array.isArray(data.content) ? data.content : []);
      })
      .catch((requestError) => {
        if (axios.isCancel(requestError)) return;
        setError(
          requestError.response?.data?.message ||
            "Search history could not be loaded. Please try again.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const removeItem = async (item) => {
    setPendingId(item.id);
    try {
      await searchApi.delete(`/history/${item.id}`);
      setHistory((current) =>
        current.filter((entry) => entry.id !== item.id),
      );
      toast.success("Removed from search history.");
    } catch (requestError) {
      toast.error(
        requestError.response?.data?.message ||
          "This search could not be removed.",
      );
    } finally {
      setPendingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#111] px-5 pb-16 pt-24 text-white md:px-10">
      <Navbar />

      <main className="mx-auto max-w-[1100px]">
        <div className="mb-7 flex items-center gap-3">
          <Clock3 className="text-red-500" size={27} />
          <div>
            <h1 className="text-3xl font-bold sm:text-4xl">Search history</h1>
            <p className="mt-1 text-sm text-zinc-400">
              Your recent searches are saved here.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center gap-3 py-10 text-zinc-300">
            <LoaderCircle className="animate-spin" size={21} />
            Loading search history…
          </div>
        ) : error ? (
          <p
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200"
          >
            <CircleAlert size={18} /> {error}
          </p>
        ) : history.length ? (
          <ul className="divide-y divide-white/10 overflow-hidden rounded-lg border border-white/10 bg-white/[0.03]">
            {history.map((item, index) => {
              const image = imageUrl(item.image);
              const createdAt = item.createdAt
                ? new Date(item.createdAt).toLocaleString()
                : "";
              return (
                <li
                  key={`${item.id}-${item.createdAt || index}`}
                  className="flex items-center gap-4 p-3 sm:p-4"
                >
                  <Link
                    to={`/search?query=${encodeURIComponent(item.title || "")}`}
                    className="flex min-w-0 flex-1 items-center gap-4 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
                  >
                    {image ? (
                      <img
                        src={image}
                        alt=""
                        loading="lazy"
                        className="h-16 w-12 shrink-0 rounded object-cover sm:h-20 sm:w-14"
                      />
                    ) : (
                      <div className="grid h-16 w-12 shrink-0 place-items-center rounded bg-zinc-800 text-zinc-500 sm:h-20 sm:w-14">
                        <Search size={18} />
                      </div>
                    )}
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">
                        {item.title || "Untitled search"}
                      </span>
                      <span className="mt-1 block text-xs text-zinc-400">
                        {displayType(item.searchType)}
                        {createdAt && ` · ${createdAt}`}
                      </span>
                    </span>
                  </Link>
                  <button
                    type="button"
                    disabled={pendingId === item.id}
                    onClick={() => removeItem(item)}
                    aria-label={`Remove ${item.title || "search"} from history`}
                    title="Remove from search history"
                    className="grid size-10 shrink-0 place-items-center rounded-full text-zinc-400 transition hover:bg-red-500/15 hover:text-red-300 disabled:cursor-wait disabled:opacity-50"
                  >
                    {pendingId === item.id ? (
                      <LoaderCircle className="animate-spin" size={19} />
                    ) : (
                      <Trash2 size={19} />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="rounded-lg border border-white/10 bg-white/[0.03] px-5 py-12 text-center">
            <Search className="mx-auto mb-4 text-zinc-500" size={30} />
            <h2 className="font-semibold">No searches yet</h2>
            <p className="mt-2 text-sm text-zinc-400">
              Your searches will appear here.
            </p>
            <Link
              to="/search"
              className="mt-5 inline-flex rounded-md bg-red-600 px-4 py-2 text-sm font-semibold transition hover:bg-red-500"
            >
              Start searching
            </Link>
          </div>
        )}
      </main>
    </div>
  );
};

export default SearchHistoryPage;
