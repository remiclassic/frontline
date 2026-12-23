$font="drawtext=fontfile='C\:/Windows/Fonts/arialbd.ttf':fontsize=19:fontcolor=0xffdf9f:box=1:boxcolor=0x11222dcc:boxborderw=8:y=23"
foreach($name in 'Combo','Finish'){
 $rate=if($name -eq 'Combo'){60}else{15}
 ffmpeg -loglevel error -y -framerate $rate -i "tmp/ironwild/v4/$name%d.jpg" -vf "${font}:x=22:text='BEFORE    /    ARENA',${font}:x=662:text='AFTER    /    V4',format=yuv420p" -c:v libx264 -preset veryfast -crf 15 -movflags +faststart "docs/ironwild/v4/$name.mp4"
}
