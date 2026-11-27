import { useState } from "react";
import {
  Bookmark,
  Clock3,
  CircleUserRound,
  Home,
  LogOut,
  Menu,
  Search,
  Tv,
  X,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuthStore } from "../store/useAuthStore";

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const { user, signout } = useAuthStore();
  const navigate = useNavigate();

  const handleSignout = async () => {
    if (await signout()) {
      navigate("/login");
    }
  };

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="fixed inset-x-0 top-0 z-50 bg-gradient-to-b from-black/90 to-transparent">
      <nav className="mx-auto flex max-w-[1500px] items-center justify-between px-5 py-4 text-white md:px-10">
        <div className="flex items-center gap-8">
          <Link
            to="/"
            className="text-2xl font-black tracking-[0.12em] text-red-600"
            onClick={closeMenu}
          >
            NETFLIX
          </Link>

          <div className="hidden items-center gap-6 text-sm text-gray-200 md:flex">
            <Link to="/" className="transition hover:text-white">
              Home
            </Link>
            <Link to="/#tv-shows" className="transition hover:text-white">
              TV Shows
            </Link>
            <Link to="/#my-list" className="transition hover:text-white">
              My List
            </Link>
            <Link to="/history" className="transition hover:text-white">
              History
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <Link
            to="/search"
            aria-label="Search titles"
            className="rounded-full p-2 transition hover:bg-white/10"
          >
            <Search size={20} />
          </Link>
          <div
            className="grid size-9 shrink-0 place-items-center overflow-hidden rounded-md border border-white/30 bg-zinc-800"
            title={user?.email || "Profile"}
          >
            {user?.profilePic && !avatarFailed ? (
              <img
                src={user.profilePic}
                alt={`${user.email || "User"} profile`}
                onError={() => setAvatarFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <CircleUserRound size={20} className="text-zinc-300" />
            )}
          </div>
          <span className="hidden max-w-48 truncate text-sm text-gray-200 sm:block">
            {user?.email}
          </span>
          <button
            type="button"
            onClick={handleSignout}
            className="hidden items-center gap-2 rounded-md border border-white/25 px-3 py-2 text-sm transition hover:bg-white/10 sm:flex"
          >
            <LogOut size={16} />
            Sign out
          </button>
          <button
            type="button"
            aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((open) => !open)}
            className="rounded-full p-2 transition hover:bg-white/10 md:hidden"
          >
            {menuOpen ? <X size={21} /> : <Menu size={21} />}
          </button>
        </div>
      </nav>

      {menuOpen && (
        <div className="border-t border-white/10 bg-black/95 px-5 py-4 text-white md:hidden">
          <div className="flex flex-col gap-1">
            <Link to="/" onClick={closeMenu} className="flex items-center gap-3 rounded px-3 py-3 hover:bg-white/10">
              <Home size={18} /> Home
            </Link>
            <Link to="/#tv-shows" onClick={closeMenu} className="flex items-center gap-3 rounded px-3 py-3 hover:bg-white/10">
              <Tv size={18} /> TV Shows
            </Link>
            <Link to="/#my-list" onClick={closeMenu} className="flex items-center gap-3 rounded px-3 py-3 hover:bg-white/10">
              <Bookmark size={18} /> My List
            </Link>
            <Link to="/history" onClick={closeMenu} className="flex items-center gap-3 rounded px-3 py-3 hover:bg-white/10">
              <Clock3 size={18} /> History
            </Link>
            <button
              type="button"
              onClick={handleSignout}
              className="flex items-center gap-3 rounded px-3 py-3 text-left hover:bg-white/10"
            >
              <LogOut size={18} /> Sign out
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
