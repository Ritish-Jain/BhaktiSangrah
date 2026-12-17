# Recording the Listen voice

The recordings in `voice/` were made on a computer with the free Kokoro-82M voice (Apache-2.0), voice `hf_beta`. The website does not need anything from this folder.

Without a recording, or after the words of a prayer change, Listen uses the voice of the visitor's phone. `npm run build` prints a note for those prayers.

## Record a new or changed prayer

It needs a Mac (`afconvert` makes the sound files), Node 22 or newer, Python 3, and a folder, the "voice kit", kept outside this project:

| In the kit | What it is |
| --- | --- |
| `kokoro.onnx`, `kokoro.json`, `hf_beta.bin` | The model, its `config.json` and the voice, from `onnx-community/Kokoro-82M-v1.0-ONNX` and `hexgrad/Kokoro-82M` on Hugging Face |
| `n/` | `npm init -y && npm install onnxruntime-node` |
| `v/` | `python3 -m venv v && v/bin/pip install --no-deps piper-tts` (only its eSpeak NG is used, for pronunciation) |

Then, from the project folder:

```
VOICE_KIT=/path/to/kit node tools/voice/record.mjs hanuman/hanuman-chalisa
```

Give one or more names, or none for every prayer. Commit the changed files in `voice/`.

## Fix a word that sounds wrong

- `hindi.py`: Hindi and Awadhi. Add the word and its sounds to `FIX`.
- `sanskrit.py`: Sanskrit and Prakrit, where every "a" is spoken.

Then record the prayer again.
