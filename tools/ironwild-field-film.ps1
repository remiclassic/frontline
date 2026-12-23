$ErrorActionPreference='Stop'
$names=@('RIFLE PATROL','TACTICAL MOVEMENT','REACTIVE COMBAT','BOW COMBAT','MIXED COMBAT','PRODUCTION')
$out='docs/ironwild/v2'
$font="drawtext=fontfile='C\:/Windows/Fonts/arialbd.ttf':fontsize=17:fontcolor=white:box=1:boxcolor=0x11222dcc:boxborderw=8:y=24"
$i=0
foreach($key in 'A','B','C','D','E','F'){
 $filter="${font}:x=24:text='$($names[$i])'"
 if($key -eq 'F'){$filter+=",${font}:x=504:text='IRONWILD V2'"}
 ffmpeg -loglevel error -y -framerate 30 -i "tmp/ironwild/v2/$key%d.jpg" -vf "$filter,format=yuv420p" -c:v libx264 -preset veryfast -crf 16 -movflags +faststart "$out/$key.mp4"
 $i++
}
@("file 'A.mp4'","file 'B.mp4'","file 'C.mp4'","file 'D.mp4'","file 'E.mp4'") | Set-Content "$out/sequences.txt" -Encoding ascii
ffmpeg -loglevel error -y -f concat -safe 0 -i "$out/sequences.txt" -c copy -movflags +faststart "$out/field.mp4"
ffmpeg -loglevel error -y -i "$out/field.mp4" -vf 'setpts=2*PTS,fps=30' -c:v libx264 -crf 17 -preset veryfast -movflags +faststart "$out/half.mp4"
