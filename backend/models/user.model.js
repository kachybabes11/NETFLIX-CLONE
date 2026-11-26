import mongoose from "mongoose";

const userSchema = mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true
  },
  password: {
    type: String,
    required: true,
    select:false
  },
  searchHistory: {
        type: Array,
        default: []
    }
});

const User = mongoose.model("User", userSchema);

export default User