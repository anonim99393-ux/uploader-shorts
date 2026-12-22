#!/bin/sh
# sh final.sh <start s> <length s> <out.mp4> : picture only: grade, bloom, dialogue text
S=$1; L=$2; O=$3; F=$(python3 -c "print(round($S*24))")
ffmpeg -loglevel error -y -framerate 24 -start_number $F -i frames/%05d.jpg -filter_complex "
[0:v]hqdn3d=0:0:2:2,scale=1920:1080:flags=lanczos,unsharp=5:5:0.45:3:3:0,format=gbrp,split[a][b];
[b]scale=480:270,curves=all='0/0 0.62/0 0.85/0.45 1/1',gblur=sigma=9,scale=1920:1080:flags=bicubic[g];
[a][g]blend=all_mode=screen:all_opacity=0.42,eq=contrast=1.04:saturation=1.07,vignette=PI/6.5,noise=alls=2:allf=t,format=yuv420p,setpts=PTS+$S/TB,fade=in:st=0:d=0.25,fade=out:st=215.3:d=1.6,ass=subs.ass:fontsdir=fonts,setpts=PTS-$S/TB,format=yuv420p[v]" \
 -map "[v]" -an -t $L -c:v libx264 -preset medium -crf ${CRF:-21} -maxrate ${MR:-3100k} -bufsize 6200k -threads 2 -pix_fmt yuv420p -r 24 $O
