"""Trim a decoded 16-bit PCM UI sound. Keep original MP3 as the master.
Usage: python3 scripts/trim-ui-click.py decoded.wav output.wav
"""
import array, math, sys, wave
with wave.open(sys.argv[1], 'rb') as source:
    params = source.getparams()
    if params.sampwidth != 2:
        raise ValueError('Expected 16-bit PCM')
    samples = array.array('h', source.readframes(params.nframes))
rate, channels = params.framerate, params.nchannels
# Reject the approximately -60 dBFS background; keep 2ms before the first -50dBFS sample.
threshold = 32768 * 10 ** (-50 / 20)
first = next(i // channels for i, value in enumerate(samples) if abs(value) > threshold)
start = max(0, first - round(rate * .002))
trimmed = samples[start * channels:]
# Sub-millisecond fade removes a potential cut discontinuity before the actual attack.
fade = round(rate * .0005)
for frame in range(fade):
    for channel in range(channels):
        i = frame * channels + channel
        trimmed[i] = round(trimmed[i] * frame / fade)
with wave.open(sys.argv[2], 'wb') as output:
    output.setparams(params)
    output.writeframes(trimmed.tobytes())
assert trimmed[fade * channels:] == samples[(start + fade) * channels:]
print(f'Removed {start / rate * 1000:.1f}ms; duration {len(trimmed) / channels / rate * 1000:.1f}ms. Attack and tail unchanged.')
