# ffmpeg recipes

If `ffmpeg` isn't on the PATH, use the one at `~/.explanatory-videos/node_modules/ffmpeg-static/ffmpeg`. Write to a new file; never overwrite the user's original.

- **Inspect:** `ffmpeg -i in.mp4` (duration, size, codecs)
- **Trim:** `ffmpeg -ss 3 -to 12.5 -i in.mp4 -c:v libx264 -crf 18 -c:a aac out.mp4`
- **Join, same format:** list the files in `list.txt` as `file 'a.mp4'`, then `ffmpeg -f concat -safe 0 -i list.txt -c copy out.mp4`
- **Speed up 1.5x:** `ffmpeg -i in.mp4 -filter_complex "[0:v]setpts=PTS/1.5[v];[0:a]atempo=1.5[a]" -map "[v]" -map "[a]" out.mp4`
- **Background music, lowered under the voice:** `ffmpeg -i in.mp4 -stream_loop -1 -i music.mp3 -filter_complex "[1:a]volume=0.25[m];[0:a]asplit[v][k];[m][k]sidechaincompress=threshold=0.03:ratio=8:release=400[d];[v][d]amix=inputs=2:duration=first:normalize=0[a]" -map 0:v -map "[a]" -c:v copy -c:a aac -shortest out.mp4`
- **Crop landscape to vertical:** `ffmpeg -i in.mp4 -vf "crop=ih*9/16:ih,scale=1080:1920" -c:a copy out.mp4` (rebuilding with `"size": "vertical"` looks better)
- **GIF:** `ffmpeg -i in.mp4 -vf "fps=12,scale=800:-1,split[a][b];[a]palettegen[p];[b][p]paletteuse" out.gif`
- **Smaller file:** `ffmpeg -i in.mp4 -c:v libx264 -crf 26 -preset slow -c:a aac -b:a 128k out.mp4`
- **Cover image:** `ffmpeg -ss 2 -i in.mp4 -frames:v 1 cover.jpg`
- **Remove silence at the start and end of a voice file:** `ffmpeg -i in.wav -af "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse" out.wav`

To narrate an existing recording, use it as `clip` beats instead of editing it here.
