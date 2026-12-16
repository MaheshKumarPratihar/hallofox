"""Prepare public story audio offline. See docs/narration.md for model sources."""

import hashlib
import json
import subprocess
import sys
from pathlib import Path

import lameenc
import numpy as np
from piper_tts import PiperVoice, SynthesisConfig

WEB = Path(__file__).resolve().parents[1]
RATE = 22050
MODELS = {
    "kerstin": "c56d70475fb99248a20e60dafbcd107475e60d7e01deec18ba65201d288d015d",
    "thorsten": "fd270eb3d1ebf91d763f8a0f949b1b1bebdfefaea18c3aaf8577dd34536e064f",
}


def load_voice(folder, name):
    path = folder / (name + ".onnx")
    if hashlib.sha256(path.read_bytes()).hexdigest() != MODELS[name]:
        raise ValueError(f"Unexpected voice model: {path}")
    return PiperVoice.load(str(path))


def prepare(samples):
    # Measure only audible frames so sentence length and pauses don't set volume.
    frame = RATE // 100
    frames = samples[: len(samples) // frame * frame].reshape(-1, frame)
    power = np.mean(frames**2, axis=1)
    active = np.flatnonzero(power > 0.011**2)
    if not active.size:
        raise ValueError("Empty sentence")
    # Keep quiet consonants on both sides. Fade only the outer 10 ms.
    speech = samples[max(0, active[0] - 9) * frame : (active[-1] + 14) * frame]
    gain = 0.12 / np.sqrt(power[active].mean())
    speech = 0.94 * np.tanh(speech * gain / 0.94)
    fade = np.linspace(0, 1, frame)
    speech[:frame] *= fade
    speech[-frame:] *= fade[::-1]
    return speech


def narrate(lines, voices, beginner):
    samples, cues = [], []
    for index, text in enumerate(lines):
        cues.append(round(sum(map(len, samples)) / RATE, 3))
        speaker = index % 2
        scale = (1.15, 1.22) if beginner else (1.07, 1.13)
        settings = SynthesisConfig(length_scale=scale[speaker])
        samples.append(np.zeros(round(RATE * 0.12)))
        for i, chunk in enumerate(voices[speaker].synthesize(text, settings)):
            if i:
                samples.append(np.zeros(round(RATE * 0.18)))
            samples.append(prepare(chunk.audio_float_array))
        samples.append(np.zeros(round(RATE * 0.54)))

    encoder = lameenc.Encoder()
    encoder.set_in_sample_rate(RATE)
    encoder.set_channels(1)
    encoder.set_bit_rate(80)
    encoder.set_quality(2)
    pcm = (np.concatenate(samples) * 32767).astype("<i2").tobytes()
    return encoder.encode(pcm) + encoder.flush(), cues


def main(folder):
    shows = json.loads(subprocess.check_output([
        "node", "--experimental-strip-types", "--input-type=module", "-e",
        'import { berlin, train } from "./app/shorts.ts";'
        'import { stories as cafe } from "./app/stories.ts";'
        "console.log(JSON.stringify({ berlin, cafe, train }));",
    ], cwd=WEB))
    voices = [load_voice(folder, name) for name in MODELS]
    dest = WEB / "public/assets/voices"
    dest.mkdir(exist_ok=True)
    manifest = {}
    for series, stories in shows.items():
        for level, story in stories.items():
            key = f"{series}-{level}"
            lines = [line[0] for line in story["lines"]]
            audio, cues = narrate(lines, voices, level in ("A1", "A2"))
            (dest / f"{key}.mp3").write_bytes(audio)
            manifest[key] = {
                "cues": cues,
                "hash": hashlib.sha256("\n".join(lines).encode() + audio).hexdigest(),
            }
            print(key, len(audio), cues, flush=True)
    (WEB / "app/voices.json").write_text(json.dumps(manifest, indent=2) + "\n")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
