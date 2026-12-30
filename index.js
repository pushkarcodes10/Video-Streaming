import "dotenv/config";
import express from "express";
import cors from "cors";
import multer from "multer";
import path from "path";
import { v4 as uuidv4 } from "uuid";
import fs from "fs";
import { exec } from "child_process"; // watch out
import { stderr, stdout } from "process";

const app = express();
const port = process.env.PORT || 5000;

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    cb(null, file.fieldname + "-" + uuidv4() + path.extname(file.originalname));
  },
});

// multer configuration

const upload = multer({ storage: storage });

app.use(
  cors({
    origin: ["http://localhost:3000", "http://localhost:5173"],
    credentials: true,
  }),
);

app.use((req, res, next) => {
  res.header("Access-Control-Allow-Origin");
  res.header(
    "Access-Control-Allow-Headers",
    "Origin, X-Requested-With, Content-Type, Accept",
  );
  next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/uploads", express.static("uploads"));

app.get("/", (req, res) => {
  res.send("Hello World");
});

app.get("/videos", async (req, res) => {
  const coursesPath = path.resolve("uploads", "courses");
  let entries;

  try {
    entries = await fs.promises.readdir(coursesPath, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") {
      return res.json({ videos: [] });
    }
    throw error;
  }

  const videos = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) {
      continue;
    }

    const playlistPath = path.join(coursesPath, entry.name, "index.m3u8");
    try {
      const playlistStat = await fs.promises.stat(playlistPath);
      if (playlistStat.isFile()) {
        videos.push({
          id: entry.name,
          videoUrl: `${req.protocol}://${req.get("host")}/uploads/courses/${entry.name}/index.m3u8`,
          modifiedAt: playlistStat.mtimeMs,
        });
      }
    } catch (error) {
      if (error.code !== "ENOENT") {
        throw error;
      }
    }
  }

  videos.sort((first, second) => second.modifiedAt - first.modifiedAt);
  res.json({
    videos: videos.map(({ id, videoUrl }) => ({ id, videoUrl })),
  });
});

app.post("/upload", upload.single("file"), function (req, res) {
  const lessonId = uuidv4();
  const videoPath = req.file.path;
  const outputPath = `./uploads/courses/${lessonId}`;
  const hlsPath = `${outputPath}/index.m3u8`;
  console.log("hlsPath", hlsPath);

  if (!fs.existsSync(outputPath)) {
    fs.mkdirSync(outputPath, { recursive: true });
  }

  // ffmpeg
  const ffmpegCommand = `ffmpeg -i ${videoPath} -codec:v libx264 -codec:a aac -hls_time 10 -hls_playlist_type vod -hls_segment_filename "${outputPath}/segment%03d.ts" -start_number 0 ${hlsPath}`;
  exec(ffmpegCommand, (error, stdout, stderr) => {
    if (error) {
      console.log(`exec error: ${error}`);
    }
    console.log(`stdout: ${stdout}`);
    console.log(`stderr: ${stderr}`);
    const videoUrl = `${req.protocol}://${req.get("host")}/uploads/courses/${lessonId}/index.m3u8`;

    res.json({
      message: "Video converted to HLS format",
      videoUrl: videoUrl,
      lessonId: lessonId,
    });
  });
});

app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
