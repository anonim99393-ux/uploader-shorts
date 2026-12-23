# sh fin.sh slug outname -> mux + verify + sheet
python3 mix.py $1 $1/silent.mp4 ../../output/$2.mp4 && python3 ../../.claude/skills/shorts-animator/scripts/verify_short.py ../../output/$2.mp4 --min 15 --max 90 > $1/verify.json; python3 -c "
import json;d=json.load(open('$1/verify.json'));print('$2',d['ok'],d['duration'],d['fps'],[k for k,v in d['checks'].items() if not v])"
ffmpeg -loglevel error -y -i ../../output/$2.mp4 -vf "fps=1,scale=150:-2,tile=16x5:padding=3" -frames:v 1 -q:v 3 $1/full.jpg; ls -la ../../output/$2.mp4 | awk '{print $5/1e6" MB"}'
