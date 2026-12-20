#!/usr/bin/env python3
"""Upload a video to the owner's YouTube channel (YouTube Data API v3, scope youtube.upload). Stdlib only.

  connect: trade the code from youtube-callback.html (env YT_CODE) for tokens -> --token-file
  post:    upload VIDEO with the metadata in --meta (JSON: title, description, tags, privacy, publish_at)
Env: YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REDIRECT_URI (connect only).
"""
import argparse, json, os, sys, urllib.parse, urllib.request, urllib.error

TOKEN_URL = "https://oauth2.googleapis.com/token"
UPLOAD_URL = "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status"


def call(url, data=None, headers=None, method=None):
    req = urllib.request.Request(url, data=data, headers=headers or {}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            return r.status, dict(r.headers), r.read()
    except urllib.error.HTTPError as e:
        sys.exit(f"HTTP {e.code} from {url.split('?')[0]}: {e.read().decode(errors='replace')[:800]}")


def token_request(fields):
    fields.update(client_id=os.environ["YT_CLIENT_ID"], client_secret=os.environ["YT_CLIENT_SECRET"])
    _, _, body = call(TOKEN_URL, urllib.parse.urlencode(fields).encode(),
                      {"Content-Type": "application/x-www-form-urlencoded"})
    return json.loads(body)


def connect(a):
    tok = token_request({"code": os.environ["YT_CODE"].strip(), "grant_type": "authorization_code",
                         "redirect_uri": os.environ["YT_REDIRECT_URI"]})
    if not tok.get("refresh_token"):
        sys.exit("Google gave no refresh_token: open youtube-callback.html again (it asks for consent every time).")
    json.dump({"refresh_token": tok["refresh_token"]}, open(a.token_file, "w"))
    print("YouTube connected.")


def post(a):
    meta = json.load(open(a.meta)) if a.meta and os.path.getsize(a.meta) else {}
    rt = json.load(open(a.token_file))["refresh_token"]
    access = token_request({"refresh_token": rt, "grant_type": "refresh_token"})["access_token"]
    title = (meta.get("title") or os.path.basename(a.video).rsplit(".", 1)[0]).replace("<", "").replace(">", "").strip()
    if "#shorts" not in title.lower():   # owner rule: every YouTube title carries #shorts
        title = title[:100 - len(" #shorts")].rstrip() + " #shorts"
    title = title[:100]
    status = {"privacyStatus": meta.get("privacy") or "private", "selfDeclaredMadeForKids": False,
              "containsSyntheticMedia": True}
    if meta.get("publish_at"):   # scheduled: must be private until then
        status.update(privacyStatus="private", publishAt=meta["publish_at"])
    tags = meta.get("tags") or []
    if isinstance(tags, str):
        tags = [t.strip().lstrip("#") for t in tags.replace("\n", ",").split(",") if t.strip()]
    body = {"snippet": {"title": title, "description": (meta.get("description") or "")[:5000].replace("<", "").replace(">", ""),
                        "tags": tags, "categoryId": str(meta.get("category") or "27")}, "status": status}
    size = os.path.getsize(a.video)
    _, h, _ = call(UPLOAD_URL, json.dumps(body).encode(), {
        "Authorization": "Bearer " + access, "Content-Type": "application/json; charset=UTF-8",
        "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(size)}, "POST")
    loc = {k.lower(): v for k, v in h.items()}["location"]
    with open(a.video, "rb") as f:
        _, _, out = call(loc, f.read(), {"Authorization": "Bearer " + access, "Content-Type": "video/mp4"}, "PUT")
    vid = json.loads(out)
    print(f"uploaded: https://youtube.com/shorts/{vid['id']} ({vid['status']['privacyStatus']}"
          + (f", publish {status['publishAt']}" if "publishAt" in status else "") + ")")


p = argparse.ArgumentParser()
p.add_argument("cmd", choices=["connect", "post"])
p.add_argument("video", nargs="?")
p.add_argument("--meta")
p.add_argument("--token-file", required=True)
a = p.parse_args()
connect(a) if a.cmd == "connect" else post(a)
