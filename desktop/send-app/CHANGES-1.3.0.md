# File Share by Evans Large 1.3.0 (Dec 11 2026)

## Faster
- Big files are read and written in large blocks straight to the disk, with the checksum worked out on the way, so nothing is read twice.
- Measured on this computer (loopback, checksum included): one 200 MB file 80.5 MB/s before, 113.6 MB/s now (1.4 times faster); 400 small files 17.5 MB/s before, 32.1 MB/s now (1.8 times faster).
- A dropped connection carries on from where it stopped.

## Phones and tablets
- iPhone, iPad and Android can send and receive in the phone's browser: scan the QR code on the computer, or type the address and the 6 digit code. Add it to the Home Screen to use it like an app.
- A phone can send files to the computer when you allow it.
- The page a phone opens holds no files and no file names; the files still need the code or the secret link.

## How to install
- Windows: download File Share Setup, open it, and if Windows shows "Windows protected your PC" press More info, then Run anyway.
- Mac: open the .dmg and drag File Share into Applications.
- iPhone and iPad: open the address shown on the computer in Safari, press Share, then Add to Home Screen.
- Android: open the address in Chrome, then Add to Home screen or Install app.
