"""Derive the closing cue from the supplied opening's own stereo material.

Input: 16-bit PCM WAV (decode the MP3 with macOS afconvert -f WAVE -d LEI16).
Output: same sample rate/channels, 16-bit WAV. Offline processing only.
Usage: python3 scripts/create-shutter-close.py decoded-opening.wav closing.wav
"""
import math
import struct
import sys
import wave


def read_pcm(path):
    with wave.open(path, 'rb') as stream:
        if stream.getsampwidth() != 2:
            raise ValueError('Expected 16-bit PCM input')
        rate, channels = stream.getframerate(), stream.getnchannels()
        raw = stream.readframes(stream.getnframes())
    pcm = struct.unpack('<' + 'h' * (len(raw) // 2), raw)
    return rate, [[pcm[i] / 32768 for i in range(c, len(pcm), channels)] for c in range(channels)]


def lowpass(values, rate, cutoff):
    decay = math.exp(-2 * math.pi * cutoff / rate)
    previous = 0.0
    result = []
    for value in values:
        previous = (1 - decay) * value + decay * previous
        result.append(previous)
    return result


def sample(values, seconds, rate):
    position = max(0, min(len(values) - 1, seconds * rate))
    index = int(position)
    fraction = position - index
    return values[index] * (1 - fraction) + values[min(index + 1, len(values) - 1)] * fraction


def ramp(t, duration):
    return math.sin(min(1, max(0, t / duration)) * math.pi / 2) ** 2


def rms(channels, frames):
    return math.sqrt(sum(v * v for channel in channels for v in channel[:frames]) / (frames * len(channels)))


def render(source, rate):
    length = len(source[0])
    duration = length / rate
    result = []
    for values in source:
        bass = lowpass(values, rate, 700)
        air = [value - low for value, low in zip(values, bass)]
        output = []
        for i in range(length):
            t = i / rate
            value = 0.0
            # The original descending bass motion, ~2 semitones lower, resolves at 1.2s.
            if t < 1.2:
                progress = t / 1.2
                envelope = ramp(t, .025) * ramp(1.2 - t, .055) * (.58 + .42 * progress)
                value += sample(bass, .01 + t * .90, rate) * envelope
            # A short reverse air gesture closes inward; the original reverb is not reversed.
            air_time = t - .99
            if 0 <= air_time < .17:
                value += sample(air, .17 - air_time * .94, rate) * math.sin(math.pi * air_time / .17) ** 2 * .16
            # Soft final seating, using the source's bass and initial transient rather than a new slam.
            seat = t - 1.105
            if 0 <= seat < .34:
                value += sample(bass, .22 + seat * .82, rate) * ramp(seat, .008) * math.exp(-seat / .075) * .36
            click = t - 1.165
            if 0 <= click < .065:
                value += sample(air, .012 + click * .88, rate) * ramp(click, .003) * ramp(.065 - click, .015) * .13
            # Preserve the opening's own acoustic tail, slightly lower in pitch.
            if t >= 1.10:
                value += sample(values, 1.03 + (t - 1.10) * .92, rate) * ramp(t - 1.10, .12) * .85
            value *= ramp(t, .012) * ramp(duration - t - 1 / rate, .08)
            output.append(value)
        result.append(output)
    # Match motion loudness without clipping or heavy limiting.
    movement_frames = min(length, int(rate * 1.22))
    target_rms = rms(source, movement_frames) * .98
    rendered_rms = rms(result, movement_frames)
    original_peak = max(abs(v) for values in source for v in values)
    rendered_peak = max(abs(v) for values in result for v in values)
    gain = min(target_rms / max(rendered_rms, 1e-12), original_peak / max(rendered_peak, 1e-12))
    return [[v * gain for v in values] for values in result]


def main():
    rate, source = read_pcm(sys.argv[1])
    result = render(source, rate)
    frames = len(result[0])
    pcm = [round(max(-1, min(1, result[channel][i])) * 32767) for i in range(frames) for channel in range(len(result))]
    assert all(math.isfinite(v) for values in result for v in values)
    assert max(abs(v) for v in pcm) < 32767
    assert all(values[0] == 0 and values[-1] == 0 for values in result)
    with wave.open(sys.argv[2], 'wb') as stream:
        stream.setnchannels(len(result)); stream.setsampwidth(2); stream.setframerate(rate)
        stream.writeframes(struct.pack('<' + 'h' * len(pcm), *pcm))
    peak = max(abs(v) for values in result for v in values)
    print(f'Created {frames/rate:.2f}s, {rate}Hz, {len(result)}ch; peak {20*math.log10(peak):.2f}dBFS')
    print(f'Overall RMS: source {20*math.log10(rms(source,frames)):.2f}dBFS; closing {20*math.log10(rms(result,frames)):.2f}dBFS')


if __name__ == '__main__':
    main()
