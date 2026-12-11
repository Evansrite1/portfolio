"""Makes the test videos and the song for the editor checks (needs ffmpeg on the PATH; the speech clip uses Windows text to speech)."""
import os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); M = os.path.join(HERE, 'media'); os.makedirs(M, exist_ok=True)
def ff(*a): subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', *a], check=True, cwd=M)
ff('-f', 'lavfi', '-i', 'testsrc2=size=640x360:rate=30:duration=8', '-f', 'lavfi', '-i', 'sine=frequency=330:duration=8', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', 'clipA.mp4')
ff('-f', 'lavfi', '-i', 'mandelbrot=size=640x360:rate=30', '-f', 'lavfi', '-i', 'anoisesrc=d=7:c=pink:a=0.05', '-t', '7', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', 'clipB.mp4')
ff('-f', 'lavfi', '-i', 'color=c=0x00ff00:size=640x360:rate=30:duration=5', '-vf', "drawbox=x='100+100*sin(t*2)':y=120:w=120:h=120:color=red@1:t=fill", '-c:v', 'libx264', '-pix_fmt', 'yuv420p', 'green.mp4')
ff('-f', 'lavfi', '-i', "aevalsrc='0.8*sin(2*PI*55*t)*exp(-25*mod(t,0.5))+0.25*(random(0)-0.5)*exp(-60*mod(t+0.25,0.5))':s=44100:d=20", '-c:a', 'libmp3lame', '-b:a', '128k', 'music.mp3')
if sys.platform == 'win32':
    ps = ("Add-Type -AssemblyName System.Speech; $s=New-Object System.Speech.Synthesis.SpeechSynthesizer; $s.SetOutputToWaveFile('%s');"
          "$s.Speak('Hello and welcome to my channel.'); $s.Speak('Today we are testing the new automatic editor. It removes the pauses and writes captions for you.'); $s.Dispose()") % os.path.join(M, 'speech.wav')
    subprocess.run(['powershell', '-NoProfile', '-Command', ps], check=True)
    ff('-i', 'speech.wav', '-af', 'adelay=1500|1500,apad=pad_dur=2', 's1.wav')
    ff('-f', 'lavfi', '-i', 'smptebars=size=640x360:rate=30', '-i', 's1.wav', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-shortest', 'talk.mp4')
print('test media in', M)
