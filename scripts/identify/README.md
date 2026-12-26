# How "Which one is mine?" is tested

The tool is `src/lib/identify.mjs`, shown at `/tools/which-is-mine`.

```sh
pip install sgp4 numpy
python fetch.py            # real passes, sites and orbits; about two hours, at the rate SatNOGS allows
python trials.py 100 11    # ten kinds of recording, 100 of each
python early.py 60 3       # eight siblings a few seconds apart
```

`trials.py` and `early.py` make recordings whose answer is known. They share no code with the tool:
python-sgp4, their own sidereal time, and a numerical derivative of range.

## The trap

Most receivers shift a recording to follow the satellite they were told to track. Undo that shift and
noise moves exactly like the tracked satellite. In 75 recordings of pure random noise built on 15 real
passes, picking the candidate with the smallest misfit returned the tracked satellite 75 times. So the
tool first asks whether anything stands out from the noise that fills the recorded window.

## What this does not prove

- Made recordings are cleaner than real ones: no fading, no drifting transmitter, no missing blocks.
- In `early.py` the orbit errors are drawn from the same law the tool assumes (`orbitTimingS`). That law
  was fitted to nine satellites near 500 km in 2026. Orbits in the first days after a launch can be worse.
- A name from the tool is strong evidence, not proof. Decode the satellite's own data to be certain.
