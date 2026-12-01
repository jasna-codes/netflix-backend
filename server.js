const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const bcrypt = require("bcrypt");
require("dotenv").config();

const app = express();
app.use(express.json());
app.use(cors());

mongoose
    .connect(process.env.MONGODB_URI)
    .then(() => console.log("MONGO DB connected"))
    .catch((err) => console.log(err));

const MoviesSchema = new mongoose.Schema({
    name: String,
    video: String,
    desc: String,
    cast: String,
    genre: String,
    cover: String,
    poster: String,
});

const UserSchema = new mongoose.Schema({
    username: String,
    email: String,
    password: String,
});

const PlaylistSchema = new mongoose.Schema({
    userId: { type: String, default: "defaultUser" },
    movieId: String,
    name: String,
    poster: String,
    desc: String,
    year: String,
    rating: String,
    genre: String,
    video: String,
    cover: String,
});

const MovieModel = mongoose.model("movies", MoviesSchema);
const UserModel = mongoose.model("users", UserSchema);
const PlaylistModel = mongoose.model("playlists", PlaylistSchema);

app.post("/signup", async (req, res) => {
    try {
        const { username, email, password } = req.body;
        if (!username || !email || !password) {
            return res.status(400).json({ message: "All fields are required" });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existingUser = await UserModel.findOne({ email: normalizedEmail });
        if (existingUser) {
            return res.status(409).json({ message: "Email already registered" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        const newUser = await UserModel.create({
            username: username.trim(),
            email: normalizedEmail,
            password: hashedPassword,
        });

        res.status(201).json({
            message: "Signup Successful",
            user: { id: newUser._id, username: newUser.username, email: newUser.email },
        });
    } catch (error) {
        res.status(500).json({ message: "Error creating account" });
    }
});

app.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ message: "Email and password are required" });
        }

        const user = await UserModel.findOne({ email: email.trim().toLowerCase() });
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }
        const match = await bcrypt.compare(password, user.password);
        if (!match) {
            return res.status(401).json({ message: "Incorrect password" });
        }
        res.json({
            message: "Login Successful",
            user: { id: user._id, username: user.username, email: user.email },
        });
    } catch (error) {
        res.status(500).json({ message: "Error logging in" });
    }
});

app.get("/Movies", async (req, res) => {
    try {
        const movie_ind = await MovieModel.find();
        res.json(movie_ind);
    } catch (error) {
        res.status(500).json({ message: "Error fetching movies" });
    }
});

// Get playlist items for the logged-in (or default) user
app.get("/playlist", async (req, res) => {
    try {
        const userId = req.query.userId || "defaultUser";
        const items = await PlaylistModel.find({ userId });
        res.json(items);
    } catch (error) {
        res.status(500).json({ message: "Error fetching playlist" });
    }
});

// Add a movie or TV show to MongoDB playlist (preventing duplicates)
app.post("/playlist", async (req, res) => {
    try {
        const userId = req.body.userId || "defaultUser";
        const { movieId, name, poster, desc, year, rating, genre, video, cover } = req.body;

        if (!name) {
            return res.status(400).json({ message: "Movie name is required" });
        }

        const existingItems = await PlaylistModel.find({ userId });
        const normalizedName = name.toLowerCase().replace(/\s+/g, "");
        const duplicate = existingItems.find(
            (item) =>
                (item.name || "").toLowerCase().replace(/\s+/g, "") === normalizedName ||
                (movieId && item.movieId === String(movieId))
        );

        if (duplicate) {
            return res.status(409).json({ message: "Already in playlist", item: duplicate });
        }

        const savedItem = await PlaylistModel.create({
            userId,
            movieId: movieId ? String(movieId) : "",
            name,
            poster: poster || "",
            desc: desc || "",
            year: year || "",
            rating: rating || "",
            genre: genre || "",
            video: video || "",
            cover: cover || "",
        });

        res.status(201).json(savedItem);
    } catch (error) {
        res.status(500).json({ message: "Error adding to playlist" });
    }
});

// Remove a movie or TV show from MongoDB playlist
app.delete("/playlist/:id", async (req, res) => {
    try {
        const deleted = await PlaylistModel.findByIdAndDelete(req.params.id);
        if (!deleted) {
            return res.status(404).json({ message: "Playlist item not found" });
        }
        res.json({ message: "Removed from playlist" });
    } catch (error) {
        res.status(500).json({ message: "Error removing from playlist" });
    }
});

app.get("/test", (req, res) => {
    console.log("Test OK");
    res.send("Test OK");
});

app.listen(5000, () => {
    console.log("port running at 5000");
});