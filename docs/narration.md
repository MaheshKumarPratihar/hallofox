# Story narration

Fina and Bruno alternate speaking turns, starting with Fina. Each story has one MP3 in `web/public/assets/voices`. The start times in `web/app/voices.json` drive the captions and speaker changes. The service worker saves the tracks for offline playback. The portable HTML embeds them directly. Neither build needs synthesis tools, an external audio service or a device voice for stories.

## Voices and credits

We synthesized the German dialogue locally using [Piper](https://github.com/OHF-Voice/piper1-gpl). We adjusted pacing, pauses and volume and encoded the results as mono MP3s.

- Fina uses [Kerstin medium](https://huggingface.co/rhasspy/piper-voices/blob/main/de/de_DE/kerstin/medium/MODEL_CARD), trained on [German voice data](https://github.com/OHF-Voice/voice-datasets) released under CC0.
- Bruno uses [Thorsten medium](https://huggingface.co/rhasspy/piper-voices/blob/main/de/de_DE/thorsten/medium/MODEL_CARD), trained on [Thorsten Voice](https://github.com/thorstenMueller/Thorsten-Voice) released under CC0.

Kerstin descends from the Hi-Fi TTS reader 92 base voice (Cori Samuel). Credit for the [Hi-Fi Multi-Speaker English TTS Dataset](https://www.openslr.org/109/) goes to Evelina Bakhturina, Vitaly Lavrukhin, Boris Ginsburg and Yang Zhang (2021), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Keep the voice credits in **All stories** in both editions. Check [Piper’s voice guidance](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/COMMERCIAL_USE.md) and the model cards before changing voices.

## When German lines change

1. Outside the checkout, prepare a Python virtual environment with `piper-tts==1.9.1`, `lameenc==1.8.1` and `numpy==2.0.2`. Download the ONNX model and its matching JSON from each of the [Kerstin](https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/kerstin/medium) and [Thorsten](https://huggingface.co/rhasspy/piper-voices/tree/main/de/de_DE/thorsten/medium) directories. Name them `kerstin.onnx`, `kerstin.onnx.json`, `thorsten.onnx` and `thorsten.onnx.json` in a separate model folder.
2. From `web`, run `python scripts/narrate.py /path/to/models` with that environment active. It reads the German scripts directly and renders all 18 tracks. The script checks model hashes. Review new sources and licenses if a hash changes.
3. Listen for clipped consonants, uneven levels and incorrect pronunciation. Verify the transcript, slow playback, seeking and the final quiz. Each render may vary slightly. Keep only the reviewed audio and matching timing entries for changed stories. Run `npx prettier --write app/voices.json`, `npm test` and the normal release checks. Tests verify the hash of each German script paired with its audio and check the cue boundaries.
