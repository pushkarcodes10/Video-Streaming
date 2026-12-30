import { useEffect, useMemo, useState } from "react";
import "./App.css";
import VideoPlayer from "./VideoPlayer.jsx";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

function App() {
  const [videos, setVideos] = useState([]);
  const [selectedVideoId, setSelectedVideoId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadVideos() {
      try {
        const response = await fetch(`${API_BASE_URL}/videos`, {
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`Could not load videos (${response.status})`);
        }

        const data = await response.json();
        if (!Array.isArray(data.videos)) {
          throw new Error("The server returned an invalid video list");
        }

        setVideos(data.videos);
        setSelectedVideoId(data.videos[0]?.id ?? "");
      } catch (fetchError) {
        if (fetchError.name !== "AbortError") {
          setError(fetchError.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadVideos();
    return () => controller.abort();
  }, []);

  const selectedVideo = videos.find((video) => video.id === selectedVideoId);
  const videoPlayerOptions = useMemo(
    () => ({
      controls: true,
      responsive: true,
      fluid: true,
      sources: selectedVideo
        ? [{ src: selectedVideo.videoUrl, type: "application/x-mpegURL" }]
        : [],
    }),
    [selectedVideo],
  );

  return (
    <>
      <h1>Video Player</h1>
      {loading && <p>Loading videos...</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && videos.length === 0 && (
        <p>No converted videos found. Upload and convert a video first.</p>
      )}
      {videos.length > 0 && (
        <>
          <label htmlFor="video-select">Choose a video: </label>
          <select
            id="video-select"
            value={selectedVideoId}
            onChange={(event) => setSelectedVideoId(event.target.value)}
          >
            {videos.map((video) => (
              <option key={video.id} value={video.id}>
                Video {video.id.slice(0, 8)}
              </option>
            ))}
          </select>
          {selectedVideo && <VideoPlayer options={videoPlayerOptions} />}
        </>
      )}
    </>
  );
}

export default App;
