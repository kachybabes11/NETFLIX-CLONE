import mongoose from "mongoose";
import bcrypt from "bcryptjs";

export const PROFILE_PICTURES = [
  "/avatar1.png",
  "/avatar2.png",
  "/avatar3.png"
];

const savedTitleSchema = new mongoose.Schema({
  tmdbId: { type: Number, required: true },
  mediaType: { type: String, enum: ["movie", "tv"], required: true },
  title: { type: String, required: true },
  posterPath: { type: String, default: null },
  releaseDate: { type: String, default: null },
  overview: { type: String, default: "" },
  voteAverage: { type: Number, default: null },
  rating: { type: Number, min: 0.5, max: 10 }
}, { _id: false });

const titleReferenceSchema = new mongoose.Schema({
  tmdbId: { type: Number, required: true },
  mediaType: { type: String, enum: ["movie", "tv"], required: true },
  addedAt: { type: Date, default: Date.now }
}, { _id: false });

const continueWatchingSchema = new mongoose.Schema({
  tmdbId: { type: Number, required: true },
  mediaType: { type: String, enum: ["movie", "tv"], required: true },
  progressSeconds: { type: Number, required: true, min: 0 },
  durationSeconds: { type: Number, required: true, min: 1 },
  lastPlayedAt: { type: Date, default: Date.now }
}, { _id: false });

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  },
  password: {
    type: String,
    required: true,
    select: false,
    minlength: 8,
    validate: {
      validator: (password) => Buffer.byteLength(password, "utf8") <= 72,
      message: "Password must not exceed 72 bytes."
    }
  },
  profilePic: {
    type: String,
    enum: PROFILE_PICTURES,
    default: PROFILE_PICTURES[0]
  },
  searchHistory: {
    type: Array,
    default: []
  },
  watchlist: {
    type: [titleReferenceSchema],
    default: []
  },
  favorites: {
    type: [titleReferenceSchema],
    default: []
  },
  ratings: {
    type: [savedTitleSchema],
    default: []
  },
  continueWatching: {
    type: [continueWatchingSchema],
    default: []
  }
});

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.set("toJSON", {
  transform: (_document, value) => {
    delete value.password;
    delete value.__v;
    return value;
  }
});

const User = mongoose.model("User", userSchema);

export default User