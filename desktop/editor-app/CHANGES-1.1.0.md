# Video Editor 1.1.0 (Dec 11 2026)

The editor itself lives on the website, so everything in "Editor" reaches web users and the 1.0.x app as soon as the site is pushed. The "App" part needs this release.

## Editor
- Tracks: text, shapes, picture in picture (overlay), main video, captions and audio, each with as many rows as you need. Drag clips between rows, drag main clips to reorder (the main track closes up by itself), drag files from the media bin onto a track. Hide and mute per track.
- Editing: split (S or Ctrl K), delete, ripple delete (Shift Delete), trim the start or end to the red line (Q and W), snapping to cuts, the red line, markers, beats and in and out points (N toggles), markers (M), in and out points (I, O, X clears), jump between cuts (Up and Down), J K L shuttle, timeline zoom (+ and -, Ctrl or Alt and scroll).
- Keyframes for position, size, turn, opacity and volume, with Even, Smooth, Speed up, Slow down, Overshoot and Jump easing. Diamonds show on the clip.
- Transitions centred on the cut: crossfade, dip to black, dip to white, slides, push, zoom through, wipes, circle, blur dissolve, spin, plus the older punch in and blur in. Length per cut, use on every cut, mix them up.
- Colour: exposure, brightness, contrast, highlights, shadows, saturation, temperature, tint, faded film, vignette. 13 film looks with a strength slider, .cube LUT files. Done on the graphics card (WebGL2) in the preview and the export.
- Effects: pixelate, colour split, film grain, sharpen, old tape, glow, camera shake, blur, mirror, invert. Green screen with colour picker, strength, soft edge and spill removal. Rectangle and circle masks with soft edge, round corners and invert. Crop, rotate, flip, 16 blend modes.
- Speed: 0.1x to 8x, speed curves (montage, hero moment, bullet time, speed burst, flash in, flash out, slow finish), play backwards, freeze frame (Shift F).
- Canvas: 9:16, 16:9, 1:1, 4:5 with blurred, black, white or colour background.
- Text: in and out animations (fade, rise, drop, slide, pop, zoom, focus, typewriter, wipe, spin), letter spacing, 7 title templates. Captions as before (word by word karaoke and 20+ looks), editable.
- Audio: volume to 200% with keyframes, fades, Clear voice (filters and levelling, heard in the preview), background noise reduction (applied in the export), music ducking under speech, beat finding with beat markers and "cut the main video on the beats".
- Auto edit, fully on the device: pick clips, an optional song, a style (Highlights, Vlog, Promo, Cinematic), a length and a shape. It measures movement, shot changes, sharpness, light, colour, loudness and speech in a background worker, removes pauses, picks the best moments, cuts on the beat, adds transitions, a title, a colour look, ducked music and captions. Everything stays editable and one Undo brings back the old timeline.
- Export: MP4 or WebM (WebCodecs) at up to 4K, GIF, PNG frames, ProRes where the browser has it; progress with time left, cancel, "only the marked part".
- Projects: save and open .veproj files (Ctrl S, Ctrl O); the timeline is also saved automatically in the browser and offered back next time.
- Offline: an offline helper keeps the editor's files; "Keep everything for offline use" also keeps the speech model.
- Timeline strips of small pictures, measured in a worker so the editor stays smooth. No sideways scrolling outside the timeline at 1280x720, 1366x768, 1920x1080 or a 390 px phone.

## App
- Works with no internet: the editor, its scripts and the speech model ship inside the app (build-web.js copies them, about 90 MB). Online it still opens the live editor.
- The window passes the app version to the page; older apps (1.0.x) see a note that 1.1.0 is ready, as well as the update prompt from update-gate.js.

## Not done
- Stabilisation: not built (no reliable motion tracking on this device fast enough).
- Face finding in auto edit only works where the browser has a built in face finder; no face model is shipped.
- Noise reduction is heard only in the exported file, not in the preview.
- Playing backwards and the J key show pictures by seeking, so they are less smooth than forward play.
- Speed curves on a clip that is then split keep the curve on both parts.
