/* File Share by Evans Large download: a Windows Setup program, a Mac .pkg installer or a Linux .deb installer (see appdl.js).
   Also adds the "How to install" and "Phones and tablets" help under the download card, unless the page already has it
   (id="fs-install", when it is written into the page itself). */
(function () {
  'use strict';
  var b = document.getElementById('fs-dl');
  if (b && window.AppDL) {
    var dl = window.AppDL({
      name: 'File Share by Evans Large',
      base: 'https://github.com/Evansrite1/portfolio/releases/download/send-latest/',
      files: { win: 'File-Share-Setup.exe', macArm: 'File-Share-mac-arm64.pkg', macIntel: 'File-Share-mac-x64.pkg', linux: 'File-Share-linux-x64.deb', linuxAlt: 'File-Share-linux-x64.AppImage' }
    });
    dl.apply(b, 'fs-dl-other').then(function (os) { var t = document.getElementById('fs-dl-tip'); if (t) t.textContent = dl.tip(os); });
  }

  /* On a phone the download button is for a computer, so say so first. */
  var mobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (mobile && b) {
    var note = document.createElement('p');
    note.className = 'help'; note.id = 'fs-phone-note';
    note.style.cssText = 'max-width:58ch;margin:10px auto 0;font-size:.9rem';
    note.textContent = 'On a phone or tablet you do not install anything. Install File Share on a computer, choose Phone or tablet there, and scan the code with this phone. See the steps below.';
    b.parentNode.insertBefore(note, b);
  }

  if (document.getElementById('fs-install')) return;
  var tool = document.getElementById('fs-tool');
  if (!tool) return;
  var HTML =
    '<section id="fs-install" class="card" style="margin-top:18px;text-align:left" aria-labelledby="fs-install-h">' +
    '<h2 id="fs-install-h">How to install</h2>' +
    '<p>File Share runs on a computer. Phones and tablets use it through their web browser, so there is nothing to install on them. Both devices must be on the same Wi-Fi.</p>' +
    '<h3>Windows</h3><ol>' +
    '<li>Press Download the installer above. You get File-Share-Setup.exe.</li>' +
    '<li>Open it from your Downloads. If Windows shows "Windows protected your PC", press More info, then Run anyway. The app is not signed yet, so Windows shows this for new apps.</li>' +
    '<li>Follow the steps and press Install. File Share opens at the end.</li>' +
    '<li>If Windows asks whether File Share may use the network, press Allow.</li></ol>' +
    '<h3>Mac</h3><ol>' +
    '<li>Download the installer for your Mac: Apple chip (M1 or newer) or Intel. Not sure? Open the Apple menu, then About This Mac.</li>' +
    '<li>Open the .pkg file. If the Mac says it cannot check the developer, open System Settings, then Privacy and Security, and press Open Anyway.</li>' +
    '<li>Follow the steps. File Share is in Applications, in the Evans Large folder.</li>' +
    '<li>If the Mac asks to allow incoming connections, press Allow.</li></ol>' +
    '<h3>iPhone and iPad</h3><ol>' +
    '<li>On the computer, open File Share and choose Phone or tablet. A QR code appears.</li>' +
    '<li>On the iPhone or iPad, open the Camera, point it at the code and tap the link. It opens in Safari. If it asks for a code, type the 6 digits shown on the computer.</li>' +
    '<li>To keep it on your Home Screen: in Safari press the Share button (the square with an arrow), then Add to Home Screen, then Add.</li>' +
    '<li>Use Get files to save files from the computer (they go to the Files app, in Downloads), and Send files to send photos, videos or files to the computer.</li></ol>' +
    '<h3>Android</h3><ol>' +
    '<li>On the computer, open File Share and choose Phone or tablet.</li>' +
    '<li>On the phone, open the Camera or Google Lens, scan the code and open the link in Chrome. Type the 6 digit code if it asks.</li>' +
    '<li>To keep it on your Home screen: in Chrome press the menu (three dots), then Add to Home screen or Install app.</li></ol>' +
    '<h3>Linux</h3><ol>' +
    '<li>Download the .deb file and open it with your software installer, or run: sudo apt install ./File-Share-linux-x64.deb</li>' +
    '<li>No installer? Use the AppImage: make it executable and open it.</li></ol>' +
    '<h3>Good to know</h3><ul>' +
    '<li>Files go straight between your devices over your Wi-Fi. Nothing is uploaded to the internet.</li>' +
    '<li>Computer to computer: both computers need File Share. Phone to computer and computer to phone: only the computer needs it.</li>' +
    '<li>Two phones cannot send to each other with File Share alone. Use a computer in the middle.</li>' +
    '<li>Keep the phone screen on and the page open while files are moving. If the Wi-Fi drops, the transfer carries on from where it stopped.</li>' +
    '<li>A Guest Wi-Fi network usually keeps devices apart. Use your main Wi-Fi.</li></ul>' +
    '</section>';
  tool.insertAdjacentHTML('afterend', HTML);
})();
