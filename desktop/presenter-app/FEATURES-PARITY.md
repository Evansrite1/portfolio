# Presenter compared with FreeShow and EasyWorship 7

This compares the main features of FreeShow (freeshow.app) and EasyWorship 7 with the Presenter, as of December 2026.
"Had already" means it was in the Presenter before this round. "Added now" means it was built in this round.
"Not possible" means a web app cannot do it, or it was left out on purpose, with the reason.

The desktop app loads the web app, so everything added here reaches the desktop app as soon as the website is updated.

## Showing things

| Feature | FreeShow | EasyWorship 7 | Presenter |
|---|---|---|---|
| Preview and live monitors, go live | Yes | Yes | Had already |
| Service order (schedule), drag to reorder | Yes | Yes | Had already |
| Black screen | Yes | Yes | Had already (key B) |
| Clear the screen | Yes | Yes (clear text, clear all) | Added now (key C clears everything; alerts and lower thirds stay until hidden) |
| Logo screen | Yes | Yes | Had already (key L added now) |
| Keyboard control: arrows, Page Up and Page Down, Space | Yes | Yes | Arrows had already. Added now: Page Up and Page Down, Space for next (or play and pause when a video is live), number keys 1 to 99 jump to a slide. None of them fire while you type in a box, in a window or in Design mode |
| Transitions between items | Fade, slide, zoom and more | Many | Fade had already. Added now: slide in, zoom and straight cut (More options, "Change between items") |
| Split screen, two things side by side | No | No | Had already |
| Studio mode (check in preview first) | Yes | Yes | Had already |
| Automatic timing, start times for items | Yes | Partly (loop) | Had already |
| Record what is on the screen | No | No | Had already |

## Outputs and stage

| Feature | FreeShow | EasyWorship 7 | Presenter |
|---|---|---|---|
| TV screen on the second display, full screen | Yes | Yes | Had already (desktop app puts it there by itself) |
| More than one output | Yes | Yes (Pro: more outputs) | Added now: "Open another TV screen window" in More options. Every window shows the same picture. Different content per output is not done (see below) |
| Stage display with clock, slide now and next slide | Yes | Yes | The page existed but there was no button. Added now: "Open the stage screen" in More options |
| Message to the stage only | Yes | Yes | Had from the phone only. Added now: Messages tab, "Message for the stage screen only" |
| Countdown and clock on the stage | Yes | Yes | Had already |

## Overlays

| Feature | FreeShow | EasyWorship 7 | Presenter |
|---|---|---|---|
| Alerts (for example nursery alerts) over the screen | Yes | Yes | Added now: Messages tab, top or bottom, five colours, hide by itself after 10 seconds to 5 minutes |
| Lower thirds (name and title) | Yes (overlays) | Yes | Added now: Messages tab, accent colour, left or centre, keep names to show again with one tap |
| Overlays stay when the slide changes | Yes | Yes | Added now (a newly opened TV screen also receives them) |

## Songs

| Feature | FreeShow | EasyWorship 7 | Presenter |
|---|---|---|---|
| Song library with search by title and words | Yes | Yes | Had already |
| Sections (verse, chorus, bridge), repeat a chorus | Yes | Yes | Had already |
| CCLI fields: writer, copyright, CCLI song number | Yes | Yes | Added now in the song editor, kept in backups |
| Church CCLI licence number and the copyright line on the screen | Yes | Yes | Added now: on the first and last slide, can be turned off |
| Import plain text | Yes | Yes | Had already |
| Import OpenLyrics (.xml) | Yes | Yes | Added now (verse order, writers, copyright, CCLI number, chords removed) |
| Import ProPresenter | 4, 5, 6, 7 | Yes | Added now: ProPresenter 4, 5 and 6 files (.pro4, .pro5, .pro6). ProPresenter 7 (.pro) is not done: it is a binary format |
| Import ChordPro | Yes | No | Added now (chords removed, chorus marked) |
| Import CCLI SongSelect files | Yes | Yes (online, with an account) | Added now: SongSelect .txt and .usr files you download. Searching SongSelect from the app needs a CCLI partner agreement, so it is not done |
| Import EasyWorship songs | Yes | Yes | Not done. EasyWorship keeps songs in a database file (.ewsx or .db, SQLite inside). A web app could read it with an extra 1 MB database reader; left out for now. Workaround: the free program OpenLP imports EasyWorship songs and saves them as OpenLyrics, which the Presenter reads |
| Starter public domain hymns | No | No | Had already |

## Scripture

| Feature | FreeShow | EasyWorship 7 | Presenter |
|---|---|---|---|
| Public domain versions included | Yes | Yes | Had KJV, WEB, BSB and ASV. Added now: AKJV, BBE, Darby, Douay-Rheims, NHEB, Webster and Young's Literal, one tap each (they need `tools/vendor/bibles/` to be on the website) |
| More free versions from the internet | Yes (API) | No | Had already (Free Use Bible API catalogue) |
| Licensed versions (NIV, NKJV, AMP, MSG, TPT) | From a file you own | Sold as add ons | Added now: "Add a Bible version from a file" for files the church owns (Zefania XML, OSIS XML, Beblia XML, USFM files, folder or zip, JSON, CSV or TSV, plain text). The window explains the publisher licence and asks the user to confirm the church may use it. No copyrighted text is included or downloaded |
| Two versions side by side | Yes | Yes | Added now: "Side by side" next to the version buttons |
| Forgiving reference typing (jn 3 16, john3:16, 1 cor 13 4-7, ps23, typos) | Yes | Yes | Added now: abbreviations, no spaces, spaces instead of colons, "v" and "vs", commas, misspelt book names ("jhon", "revalation") and "john 316" |
| Book name suggestions as you type, Tab to accept | Yes | Yes | Had already |
| Enter shows, Up and Down move one verse, Esc clears | Yes | Yes | Enter had already. Added now: Up and Down move the verse (and keep it on the screen if it was showing), Esc clears |
| Search the words of the Bible | Yes | Yes | Had already. Added now: all the words in any order, exact phrase first, faster |
| Say a passage out loud | No | No | Had already but hidden. Added now: the microphone button is visible, the speech model loads while the pointer moves to the button, answers come quicker (no word timings), and spoken ranges like "four to seven" are understood |
| Listen to the sermon and find the verses | No | No | Had already |

## Media

| Feature | FreeShow | EasyWorship 7 | Presenter |
|---|---|---|---|
| Photos, videos, audio, PDFs | Yes | Yes | Had already |
| Video backgrounds behind words | Yes | Yes | Had already (12 starter backgrounds) |
| Media playlist, background music | Yes (audio playlists) | Yes | Added now: Media tab, "Background music" plays every audio file in Media in order, with volume, next and fade out |
| Cameras, capture cards, screen sharing | Yes | Yes (Pro) | Had already |
| YouTube, Vimeo, web pages | Yes | Yes | Had already |
| PowerPoint | Imports | Imports | Save as PDF first (had already). Reading .pptx itself is not done |

## Look and design

| Feature | FreeShow | EasyWorship 7 | Presenter |
|---|---|---|---|
| Themes for songs and scripture | Yes | Yes | Had colour looks and text layout. Added now: any design can be the look of every song, every verse, or one item |
| Slide designer | Yes | Yes (text boxes, shapes) | Added now: Design mode (see below) |
| Countdown slides | Yes | Yes | Had already. Added now: a countdown design template with live {countdown}, {clock} and {date} words |

Design mode (added now): a page at the shape of the TV screen; words, boxes, circles, lines and pictures from the computer; colour, blend, glow, picture or video backgrounds with a darken control; drag to move, handles to resize, a round handle to turn; guides that snap to the middle, the edges and other parts; layers (to front, forward, backward, to back) and a layer list; font, size, weight, colour, alignment, line height, letter spacing, italic, capitals, shadow and outline; see through; undo and redo (Ctrl+Z, Ctrl+Y), duplicate (Ctrl+D), copy, cut and paste, Delete, arrow keys to nudge, paste a picture from the clipboard; several pages per design; templates for song words, Bible verse, announcement, sermon title, countdown and welcome; saved in the Library (Designs tab); the TV screen draws designs with the same code, so they look the same.

## Remote control and updates

| Feature | FreeShow | EasyWorship 7 | Presenter |
|---|---|---|---|
| Phone remote with live picture | Yes | Yes (app) | Had already (scan a code, up to two phones) |
| Phone as a camera | No | No | Had already |
| Updates | Yes | Yes | Desktop app had them. Added now: the web app shows "A new version is available" with a Reload button |
| Works without internet | Yes | Yes | Had already. Added now: the main pages are saved the first time, the Bible version in use is saved, and the speech files are used from their saved copy |

## Not possible in a web app, or left out, and why

- NDI output: out of scope for this round. NDI needs a native library, so it could only come to the desktop app.
- SDI or Blackmagic output cards: need native drivers.
- A different picture on each output (for example words only on one screen and a full picture on another): possible, but not built now. Today every TV screen window shows the same thing.
- Sound to a chosen speaker for each output: browsers can pick an audio device for a video (setSinkId) only in some cases; not built now.
- ProPresenter 7 and EasyWorship song databases: binary formats (protobuf and SQLite). Possible with extra readers; not built now. Use OpenLP to convert to OpenLyrics.
- Licensed Bibles (NIV, NKJV, AMP, MSG, TPT) inside the app: the publishers own them and license them. They must come from a file the church is allowed to use.
- Searching CCLI SongSelect or Planning Center from the app: needs partner agreements and accounts.
- MIDI or lighting (DMX) control: Web MIDI exists in Chrome and Edge but was not built now; DMX needs hardware drivers.
- Streaming straight to YouTube or Facebook from the page: needs a paid relay server. OBS Studio does it (the Go live online window explains this).
- Reading PowerPoint files directly: needs a large converter; saving as PDF works today.
