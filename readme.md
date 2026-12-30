# Video Streaming Project

This project converts uploaded video files into HLS streams and provides a web page for browsing and playing the converted videos.

## Guide for Non-Technical Users

### What the application does

The application has a backend service that converts videos and a frontend page that lists available converted videos. The newest video is selected automatically, and you can choose a different video from the list.

The frontend currently plays videos; it does not include an upload form. Videos must first be converted through the backend upload endpoint.

### What you need

- Node.js and npm
- FFmpeg installed and available as `ffmpeg` in your terminal

To confirm FFmpeg is available, open a terminal and run:

```text
ffmpeg -version
```

### Start the application

1. In the project folder, create or update a `.env` file with:

   ```text
   PORT=8000
   ```

   The frontend connects to port 8000 by default.

2. Open a terminal in the project folder and install the backend dependencies:

   ```sh
   npm install
   ```

3. Start the backend:

   ```sh
   npm run dev
   ```

   Keep this terminal open. The backend should report that it is running on port 8000.

4. Open a second terminal, install the frontend dependencies, and start the frontend:

   ```sh
   cd frontend
   npm install
   npm run dev
   ```

5. Open the local address printed by Vite, usually `http://localhost:5173`.

Converted videos are discovered in the `uploads/courses` folder. If the list is empty, upload and convert a video through the backend before opening or refreshing the player page.

## Technical Guide

### Architecture

- **Backend:** Express server in `index.js`. Multer stores uploaded source files in `uploads/`, and FFmpeg creates HLS playlists and segments under `uploads/courses/<video-id>/`.
- **Frontend:** React and Vite application in `frontend/`. It requests the available video list and uses Video.js to play the selected HLS playlist.
- **Video storage:** The filesystem is the catalog. No database is used; a video is listed when its course folder contains an `index.m3u8` file.

### Requirements

- Node.js compatible with the versions of the installed project dependencies
- npm
- FFmpeg available on `PATH`

### Configuration

| Variable | Used by | Default | Description |
| --- | --- | --- | --- |
| `PORT` | Backend | `5000` | Port used by the Express server. Set it to `8000` to match the frontend's default API address. |
| `VITE_API_URL` | Frontend | `http://localhost:8000` | Backend base URL used for the video-list request. Set this when the backend runs on a different host or port. |

For local development with the defaults used by the frontend, create a root `.env` file containing `PORT=8000`. If you instead use the backend's default port, set `VITE_API_URL=http://localhost:5000` in `frontend/.env`. Restart the Vite server after changing frontend environment variables.

### Install and run

From the repository root, install and start the backend:

```sh
npm install
npm run dev
```

In another terminal, install and start the frontend:

```sh
cd frontend
npm install
npm run dev
```

To build or lint the frontend:

```sh
cd frontend
npm run build
npm run lint
```

### API

#### `GET /videos`

Returns HLS playlists discovered under `uploads/courses`, ordered newest first:

```json
{
  "videos": [
    {
      "id": "video-id",
      "videoUrl": "http://localhost:8000/uploads/courses/video-id/index.m3u8"
    }
  ]
}
```

If the courses folder does not exist or contains no completed playlists, the endpoint returns an empty `videos` array.

#### `POST /upload`

Accepts a `multipart/form-data` file field named `file`. The backend stores the source video, converts it to HLS with FFmpeg, and returns a JSON response containing `videoUrl` and `lessonId`.

Example request:

```sh
curl -F "file=@path/to/video.mp4" http://localhost:8000/upload
```

#### `GET /uploads/...`

Serves uploaded source files and generated HLS playlists/segments as static files.

### Troubleshooting

- **The page says “Failed to fetch”:** Confirm the backend is running and that `VITE_API_URL` points to the same host and port. The backend allows frontend origins `http://localhost:3000` and `http://localhost:5173`.
- **No videos are listed:** Check that `uploads/courses` contains video folders with an `index.m3u8` playlist.
- **A playlist loads but playback fails:** Check that FFmpeg completed conversion and that the playlist's `.ts` segment files are present beside `index.m3u8`.
- **The backend cannot run FFmpeg:** Install FFmpeg, add its executable directory to `PATH`, and restart the terminal and backend process.