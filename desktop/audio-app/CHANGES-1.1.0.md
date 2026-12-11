# Audio by Evans Large 1.1.0

## Recording
- Record window with a live input level meter, input choice, monitoring (hear yourself through the track), count-in and punch in.
- IN meter in the transport while recording, with peak hold.
- COUNT button (key C): one bar of clicks before recording starts.
- PUNCH button (key P): records only inside the time selection or the loop, starting one bar early so you hear the lead-in.
- Takes: recording over existing audio keeps the older take as an inactive clip. Right click a clip and pick the take to use.
- A whole recording (including takes and punch) is one undo step.

## Editing
- Select tool (key T switches Move and Select): drag across the waveform to select a stretch of time, like Audacity.
  With the Move tool, dragging on empty space also selects time.
- Cut, copy, paste (Ctrl+X, C, V), delete and close the gap (Delete), silence (Ctrl+L), trim to selection (Ctrl+T),
  split at both edges of a selection (S).
- Effects menu: gain, normalize, fade in, fade out, reverse, pitch shift, automatic noise reduction, and any plugin applied
  to the selection with a preview.
- Clip gain, pitch shift, noise reduction and inactive (muted) clips from the clip right click menu.
- Automatic crossfades when clips on the same track overlap.
- Apply plugins to a track (render) from the Track menu.
- Undo lasts the whole session.

## Plugins
- New: Parametric EQ (high pass, low shelf, three bands, high shelf, low pass, with a response curve).
- New: Noise reduction (spectral, real time). Follows the noise by itself, or learns it from a selected stretch of noise.
- New: Pitch correction (basic): key, scale, retune speed, amount.
- Plugins share one small interface (see tools/am/plugins/host.js), so new ones are a single file.

## Auto edit and master
- Auto edit first asks for the song details (title, artist, album, genre, year, cover art) with a Skip button.
- Then it trims the silence at the start and end, turns down steady background noise, applies a gentle EQ and gentle
  compression, and sets the loudness to the chosen target (for example -14 LUFS) with peaks held under -1 dB.
- Saves WAV (16 or 24 bit) or MP3 (192 or 320 kbps) with the details and cover written into the file.
  You can play the master, save it again or put it in the project as a new track.

## Files
- Song details are written into every export: MP3 gets an ID3 tag with the cover, WAV gets LIST INFO and ID3 chunks.
- Save and open the whole project as one file (.aeproj): File menu, Ctrl+Shift+S and Ctrl+O, or drop the file on the window.

## Speed
- Heavy jobs (time stretch, pitch shift, mastering, noise reduction, WAV encoding) run in a background worker.
- Long files draw from precomputed waveform peaks, and zoomed-in views read only the samples on screen.
- The window paints first and draws the timeline right after, so it opens quickly even on a cold start.
- Mouse wheel on the ruler zooms; Ctrl+wheel and trackpad pinch zoom; two-finger pinch on touch screens.

## App
- Opens straight into the studio (no start screen), with the app name in the title bar.
- Version 1.1.0. Older versions see the "new version is ready" prompt and update themselves.
