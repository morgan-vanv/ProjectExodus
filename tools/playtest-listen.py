#!/usr/bin/env python3
"""A transcript of a watched playtest, with no recording kept.

    python3 tools/playtest-listen.py Sam            listen to the call and the mic until Ctrl+C, then write the transcript
    python3 tools/playtest-listen.py Sam --keep-audio   the same, and keep the two tracks as .ogg
    python3 tools/playtest-listen.py Sam --file a.mp3   transcribe a recording made some other way (one track)
    python3 tools/playtest-listen.py "Sam and Ash" --dir ~/Downloads/craig-abc/
                                                    a group: one track a person (Craig's download), each named

Three or more in a call: the call is one mixed track, so live listening can only say "you" and "the call". For a
named line per person, record the call with Craig (a Discord bot that records each person as their own track), unzip
its multi-track download, and pass the folder with --dir: each file is named for its speaker. --file Name=path works
for tracks from anywhere else, as many times as there are people.

Linux with PipeWire or PulseAudio (Morgan's PC). It records two tracks while the session runs: what the computer plays
(the Discord call, so the tester) and the default mic (whoever runs it). Two tracks give "who spoke" for free. When the
session ends, Whisper turns both into text on the graphics card, or the processor if there is none, and the audio is
deleted unless --keep-audio is given.

Each line carries the clock time, so it lines up with the run tape's trail (its clock seconds count from the run file's
"began"). The transcript lands in ~/Playtests/<date> <name> watched/transcript.txt, named as the Drive Playtests folder
names its sessions, ready to drag in.

Needs: ffmpeg, and faster-whisper in a Python it has builds for (3.12; 3.15 is too new for its packages):
    uv python install 3.12 && uv venv -p 3.12 ~/.venvs/listen && uv pip install -p ~/.venvs/listen faster-whisper
    ~/.venvs/listen/bin/python tools/playtest-listen.py Sam
The model downloads on first use (about 500 MB for small.en, 1.5 GB for medium.en).
Ask first: "OK if I transcribe our call? Only Charles and I read it, and the audio isn't kept."
"""
import argparse
import datetime as dt
import os
import shutil
import signal
import subprocess
import sys
import tempfile
import time


def record(tracks, folder):
    """Records each (label, pulse source) to a 16 kHz mono wav until Ctrl+C. Returns {label: path}."""
    procs, paths = [], {}
    for label, source in tracks:
        path = os.path.join(folder, f"{label.lower()}.wav")
        cmd = ["ffmpeg", "-loglevel", "error", "-nostdin", "-f", "pulse", "-i", source, "-ac", "1", "-ar", "16000", "-y", path]
        # each in its own group, so Ctrl+C reaches only this script, which then stops them cleanly and the wav files close
        procs.append(subprocess.Popen(cmd, start_new_session=True))
        paths[label] = path
    print("Listening. Ctrl+C when the session ends.", flush=True)
    try:
        while all(p.poll() is None for p in procs):
            time.sleep(0.5)
    except KeyboardInterrupt:
        pass
    for p in procs:
        if p.poll() is None:
            p.send_signal(signal.SIGINT)
    for p in procs:
        try:
            p.wait(timeout=10)
        except subprocess.TimeoutExpired:
            p.kill()
    failed = [label for (label, _), p in zip(tracks, procs) if p.returncode not in (0, 255, -signal.SIGINT)]
    if failed:
        print(f"ffmpeg could not record: {', '.join(failed)}. List the sources with `pactl list short sources`.", file=sys.stderr)
    return {k: v for k, v in paths.items() if os.path.exists(v) and os.path.getsize(v) > 1000}


def cuda_libs():
    """Loads the CUDA libraries pip installs (nvidia-cublas-cu12, nvidia-cudnn-cu12), if they are there, so the graphics
    card can be used without setting LD_LIBRARY_PATH: a library loaded once is found again by name."""
    import ctypes
    import glob

    try:
        import nvidia
    except ImportError:
        return
    libs = sorted(
        (f for base in nvidia.__path__ for f in glob.glob(os.path.join(base, "*", "lib", "lib*.so*"))),
        key=lambda f: (0 if "cublas" in f else 1, f),  # cuDNN needs cuBLAS first
    )
    for f in libs:
        try:
            ctypes.CDLL(f, mode=ctypes.RTLD_GLOBAL)
        except OSError:
            pass


def load_model(name):
    from faster_whisper import WhisperModel
    import numpy as np

    cuda_libs()
    try:
        model = WhisperModel(name, device="cuda", compute_type="float16")
        # the card's libraries load only at the first use, so try a second of silence now rather than fail at the end
        list(model.transcribe(np.zeros(16000, dtype=np.float32), language="en")[0])
        print("Transcribing on the graphics card.", flush=True)
        return model
    except Exception as e:  # no card, or no CUDA libraries: slower, the same words
        print(f"Transcribing on the processor, which is slower ({str(e)[:80]}).", flush=True)
        print("For the graphics card: uv pip install -p ~/.venvs/listen nvidia-cublas-cu12 'nvidia-cudnn-cu12==9.*'", flush=True)
        return WhisperModel(name, device="cpu", compute_type="int8")


def audio(path):
    """A track as 16 kHz mono samples, decoded by ffmpeg. faster-whisper can decode files itself, through PyAV, but a
    newer PyAV than it was written for refuses its call (open() got an unexpected keyword argument 'metadata_errors')."""
    import numpy as np

    raw = subprocess.run(
        ["ffmpeg", "-loglevel", "error", "-nostdin", "-i", path, "-f", "f32le", "-ac", "1", "-ar", "16000", "-"], capture_output=True, check=True
    ).stdout
    return np.frombuffer(raw, dtype=np.float32)


def transcribe(model, tracks):
    """[(start seconds, label, text)] for every track, in time order."""
    lines = []
    for label, path in tracks.items():
        segments, _ = model.transcribe(audio(path), vad_filter=True, language="en")
        for s in segments:
            text = s.text.strip()
            if text:
                lines.append((s.start, label, text))
    lines.sort(key=lambda x: (x[0], x[1]))
    return lines


def write(lines, began, name, out, note):
    clock = lambda s: (began + dt.timedelta(seconds=s)).strftime("%H:%M:%S")
    with open(out, "w", encoding="utf-8") as f:
        f.write(f"Playtest with {name}, {began:%Y-%m-%d}, from {began:%H:%M}. {note}\n")
        f.write("Clock time, then who spoke. The run tape's trail counts seconds from the run file's \"began\".\n\n")
        last = None
        for start, label, text in lines:
            # a run of lines from one speaker reads as one turn
            f.write(f"[{clock(start)}] {label}: {text}\n" if label != last else f"           {text}\n")
            last = label


def main():
    a = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    a.add_argument("name", help="the tester's first name or nickname")
    a.add_argument("--me", default="Morgan", help="who is on the mic (default Morgan)")
    a.add_argument(
        "--file", action="append", default=[], help="transcribe this recording instead of listening; Name=path names its speaker (repeat for each)"
    )
    a.add_argument("--dir", help="transcribe every audio file in this folder, one speaker each, named for the file (Craig's multi-track download)")
    a.add_argument("--keep-audio", action="store_true", help="keep the tracks as .ogg beside the transcript")
    a.add_argument("--model", default="medium.en", help="Whisper model: small.en is faster, medium.en more accurate")
    a.add_argument("--call", default="@DEFAULT_MONITOR@", help="the source the call plays on (default: what the computer plays)")
    a.add_argument("--mic", default="@DEFAULT_SOURCE@", help="the mic's source (default: the default mic)")
    a.add_argument("--out", default=os.path.expanduser("~/Playtests"), help="where session folders go")
    o = a.parse_args()

    if not shutil.which("ffmpeg"):
        sys.exit("ffmpeg is needed: install it with your package manager.")
    try:
        import faster_whisper  # noqa: F401  checked before the session, not after it
    except ImportError:
        sys.exit("faster-whisper is needed: pip install faster-whisper")

    began = dt.datetime.now()
    folder = os.path.join(o.out, f"{began:%Y-%m-%d} {o.name} watched")
    os.makedirs(folder, exist_ok=True)
    work = tempfile.mkdtemp(prefix="playtest-")
    try:
        given = files(o.file, o.dir)
        if o.dir and not given:
            sys.exit(f"No audio files in {o.dir}.")
        if given:
            # tracks from one recording start together: the session began the longest one's length before it was saved
            first = max(given.values(), key=duration)
            began = dt.datetime.fromtimestamp(os.path.getmtime(first)) - dt.timedelta(seconds=duration(first))
            tracks = given
        else:
            tracks = record([(o.name, o.call), (o.me, o.mic)], work)
            if not tracks:
                sys.exit("Nothing was recorded.")
        print("Transcribing...", flush=True)
        try:
            lines = transcribe(load_model(o.model), tracks)
        except Exception:
            # the session's words are not lost to a crash: the tracks stay, to transcribe again with --file
            for label, path in tracks.items():
                if not given:
                    shutil.copy(path, os.path.join(folder, os.path.basename(path)))
            print(f"Transcribing failed; the audio is kept in {folder} (transcribe it with --file).", file=sys.stderr)
            raise
        kept = ""
        if o.keep_audio and not given:
            for label, path in tracks.items():
                subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", path, "-c:a", "libopus", os.path.join(folder, f"{label.lower()}.ogg")], check=False)
            kept = "Audio kept beside it: delete it after 90 days."
        out = os.path.join(folder, "transcript.txt")
        write(lines, began, o.name, out, kept or "No audio was kept.")
        print(f"{len(lines)} lines written to {out}")
    finally:
        shutil.rmtree(work, ignore_errors=True)


AUDIO = (".flac", ".wav", ".ogg", ".opus", ".mp3", ".m4a", ".aac", ".webm", ".mka")


def speaker(path):
    """A speaker's name from a track's file name. Craig names them like 1-sam_1234.flac: the order, the name, a number."""
    import re

    stem = os.path.splitext(os.path.basename(path))[0]
    stem = re.sub(r"^\d+-", "", stem)
    stem = re.sub(r"_\d+$", "", stem)
    return stem or "Speaker"


def files(given, folder):
    """{speaker: path} from --file (Name=path, or a bare path) and --dir."""
    out = {}
    for f in given:
        name, _, path = f.rpartition("=") if "=" in f and not os.path.exists(f) else ("", "", f)
        out[name or (speaker(path) if len(given) > 1 else "Speaker")] = os.path.expanduser(path)
    if folder:
        for f in sorted(os.listdir(os.path.expanduser(folder))):
            if f.lower().endswith(AUDIO):
                out[speaker(f)] = os.path.join(os.path.expanduser(folder), f)
    return out


def duration(path):
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", path], capture_output=True, text=True
    )
    try:
        return float(r.stdout.strip())
    except ValueError:
        return 0.0


if __name__ == "__main__":
    main()
