# Musica del reel: 16 battute di ritmo, il vuoto, il colpo grosso, poi la coda vera del brano. uso: audio.py <brano.wav> <uscita.wav>
import subprocess, sys, numpy as np
r = subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-ac','2','-ar','48000','-f','f32le','-'], capture_output=True, check=True)
x = np.frombuffer(r.stdout, np.float32).reshape(-1, 2).copy(); sr = 48000; B = 60 / 118; m = np.abs(x).max(1)
def attacco(b):                                    # inizio preciso del colpo vicino alla battuta b
    c = int((b * B + .0) * sr); z = m[c - int(.12 * sr):c + int(.12 * sr)]; q = np.array([z[i:i + 96].max() for i in range(0, len(z) - 96, 24)]); d = np.diff(q)
    return (c - int(.12 * sr) + 24 * int(np.argmax(q > .55 * q.max()))) / sr
for b in (10, 11, 12, 14, 26, 30, 106, 126, 134): print(b, round(attacco(b) - b * B, 4))
da = float(sys.argv[3]) if len(sys.argv) > 3 else 0  # scarto fisso tra griglia e colpi
N = int(37.5 * B * sr); out = np.zeros((N, 2), np.float32); p = lambda b: int(round((b * B + da) * sr))
a = int(24 * B * sr); out[:a] = x[p(10):p(10) + a]; j = p(126); s = x[j:j + N - a]; out[a:a + len(s)] = s
f = 240; w = np.linspace(0, 1, f)[:, None]; out[a - f:a] = out[a - f:a] * (1 - w) + x[j - f:j] * w
out[:48] *= np.linspace(0, 1, 48)[:, None]; k = int(.5 * sr); out[-k:] *= np.linspace(1, 0, k)[:, None]
print([round(20 * np.log10(np.sqrt((out[int(q / 2 * B * sr):int((q + 1) / 2 * B * sr)] ** 2).mean()) + 1e-6), 1) for q in range(24, 75)])
subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','48000','-ac','2','-i','-',sys.argv[2]], input=out.tobytes(), check=True)
