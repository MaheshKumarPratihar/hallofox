import { ArrowRight, CirclePause, CirclePlay, Play } from "lucide-react";
import { useState } from "react";
import { levels, type Level } from "./course";
import { berlin, train } from "./shorts";
import { stories } from "./stories";
import BerlinScene from "./BerlinScene";
import CafeScene from "./CafeScene";
import TrainScene from "./TrainScene";
import StoryPlayer from "./StoryPlayer";
import "./shelf.css";

const series = [
  { id: "berlin", place: "Berlin", Scene: BerlinScene, scripts: berlin },
  { id: "cafe", place: "Café am Park", Scene: CafeScene, scripts: stories },
  { id: "train", place: "Im Zug", Scene: TrainScene, scripts: train },
] as const;

export type Series = (typeof series)[number];

export default function StoryShelf({
  level,
  seeAll,
}: {
  level: Level;
  seeAll?: () => void;
}) {
  const [previews, setPreviews] = useState(true);
  const [selected, select] = useState<{ show: Series; level: Level }>();
  return (
    <section
      className={seeAll ? "scenes featured" : "scenes library"}
      aria-label="Animated stories"
    >
      <div className="section-title">
        <h2>{seeAll ? "Animated stories" : "All levels"}</h2>
        <button
          className="preview-switch"
          onClick={() => setPreviews(!previews)}
          aria-label={previews ? "Pause previews" : "Play previews"}
          title={previews ? "Pause previews" : "Play previews"}
        >
          {previews ? <CirclePause size={19} /> : <CirclePlay size={19} />}
        </button>
        {seeAll && (
          <button className="all-stories" onClick={seeAll}>
            All stories <ArrowRight size={17} />
          </button>
        )}
      </div>
      <div className="story-grid" data-paused={!previews || !!selected}>
        {series.map((show) => {
          const { place, Scene, scripts } = show;
          const play = (level: Level) => select({ show, level });
          return (
            <div className="series" key={place}>
              <button
                className="poster"
                aria-label={`Play ${scripts[level].title}, ${level}`}
                aria-haspopup="dialog"
                onClick={() => play(level)}
              >
                <Scene level={level} speaker={-1} />
                <span className="poster-label">
                  <span>
                    <Play size={17} fill="currentColor" />
                  </span>
                  {scripts[level].title}
                </span>
              </button>
              {!seeAll && (
                <div className="episode-list">
                  <h2 lang="de">{place}</h2>
                  {(Object.keys(levels) as Level[]).map((key) => (
                    <button
                      key={key}
                      aria-haspopup="dialog"
                      className={key === level ? "current-level" : ""}
                      onClick={() => play(key)}
                    >
                      <b>{key}</b> {scripts[key].title}
                      <Play size={16} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
      {!seeAll && (
        <details className="story-credits">
          <summary>Voice credits</summary>
          Fina and Bruno use synthetic German speech made with Piper’s Kerstin
          and Thorsten voices. We adjusted pacing and volume for listening
          practice. Kerstin’s base model used the{" "}
          <a href="https://www.openslr.org/109/">
            Hi-Fi Multi-Speaker English TTS Dataset
          </a>{" "}
          by Evelina Bakhturina, Vitaly Lavrukhin, Boris Ginsburg and Yang Zhang
          (2021), licensed under{" "}
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
        </details>
      )}
      {selected && (
        <StoryPlayer {...selected} close={() => select(undefined)} />
      )}
    </section>
  );
}
