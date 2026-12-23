"""Align the browser video to the screenshot at the start of gameplay."""
from pathlib import Path
import subprocess

def start_frame(video,reference,guess):
 # Match the first screenshot. Writing the audio and trajectory before the
 # browser closes otherwise adds a variable tail to the raw recording.
 left=max(0,guess-5)
 log=Path('tmp')/(reference.stem+'-ssim.log')
 subprocess.check_call(['ffmpeg','-loglevel','error','-filter_complex_threads','1','-threads','1','-ss',str(left),'-t','7','-i',video,'-i',reference,
   '-filter_complex',f'[0:v]scale=256:144,format=gray[a];[1:v]scale=256:144,format=gray[b];[a][b]ssim=stats_file={log.as_posix()}','-f','null','-'])
 scores=[float(row.split()[2].split(':')[1]) for row in log.read_text().splitlines()]
 return max(0,left+scores.index(max(scores))/25-.045) if scores and max(scores)>.9 else max(0,guess-.2)


def encode(video,out,name,length,failed=False):
 duration=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',video]))
 offset=start_frame(video,out/(name+'-spawn.jpg'),duration-length)
 target=out/(name+('-partial' if failed else '')+'.mp4')
 subprocess.check_call(['ffmpeg','-loglevel','error','-y','-ss',str(offset),'-i',video,'-i',out/(name+'.weba'),
   '-c:v','libx264','-threads','6','-preset','veryfast','-crf','20','-pix_fmt','yuv420p',
   '-c:a','aac','-movflags','+faststart','-shortest',target])
