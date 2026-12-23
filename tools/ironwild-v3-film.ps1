$font="drawtext=fontfile='C\:/Windows/Fonts/arialbd.ttf':fontsize=16:fontcolor=white:box=1:boxcolor=0x11222dcc:boxborderw=8:y=23"
foreach($name in 'Sword','Movement','Reload'){
 ffmpeg -loglevel error -y -framerate 30 -i "tmp/ironwild/v3/$name%d.jpg" -vf "${font}:x=22:text='V2    /    $name',${font}:x=502:text='V3    /    $name',format=yuv420p" -c:v libx264 -preset veryfast -crf 15 -movflags +faststart "docs/ironwild/v3/$name.mp4"
}
ffmpeg -loglevel error -y -i docs/ironwild/v3/Sword.mp4 -i docs/ironwild/v3/Movement.mp4 -i docs/ironwild/v3/Reload.mp4 -filter_complex '[0:v][1:v][2:v]concat=n=3:v=1:a=0,setpts=2*PTS,fps=30' -c:v libx264 -preset veryfast -crf 16 -movflags +faststart docs/ironwild/v3/half.mp4
