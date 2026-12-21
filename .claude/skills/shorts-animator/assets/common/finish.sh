# finish.sh <dir> <outname> : mux silent.mp4 + mix.wav at -14 LUFS
set -e;D=$1;O=$2
M=$(ffmpeg -i $D/mix.wav -af loudnorm=I=-14:TP=-2:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
II=$(echo "$M"|python3 -c "import json,sys;d=json.load(sys.stdin);print(f\"measured_I={d['input_i']}:measured_TP={d['input_tp']}:measured_LRA={d['input_lra']}:measured_thresh={d['input_thresh']}:offset={d['target_offset']}\")")
G=${GAIN:-5.4}
ffmpeg -y -v error -i $D/silent.mp4 -i $D/mix.wav -af "loudnorm=I=-14:TP=-2:LRA=11:$II:linear=true,acompressor=threshold=0.2:ratio=3:attack=5:release=80,volume=${G}dB,alimiter=limit=0.75:level=false,aresample=48000" -c:v libx264 -crf ${CRF:-22} -preset medium -pix_fmt yuv420p -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart $O
ffmpeg -i $O -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):" | tail -2
