Progress indicators come in four forms: the linear bar and the ring, each flat or
wavy. A value makes the flat forms determinate and draws only that share of the
track; without one they run their indeterminate animation. The wavy linear bar
does the same for a finite value, while `CircularWavyProgress` loops by default
(`indeterminate` defaults to `true`): pass `indeterminate={false}` with a `value`
for the determinate wavy arc. Both wavy forms treat a missing or non-finite value
(`NaN`, `±Infinity`) as indeterminate, and hand off smoothly between the loop and
the determinate shape on the same canvas. They also take the wave's amplitude
and wavelength, and the ring derives its wave count from `wavelength` unless it
is given `waves`.

The determinate linear bar draws a 4dp stop dot at the track's end. Keep it when
the track's contrast against the surface is below 3:1 — the dot is what marks where
the progress ends.

Embedded in another component, pass the same colour as that component's label or
icon and remove the track: accessibility guidance is explicit that an embedded
indicator should not draw one. Both linear forms (`LinearProgress`, flat or
`shape="wavy"`, and `WavyLinearProgress`) take `trackColor={null}` to drop the
track; the circular rings take only a colour, so a determinate ring keeps its
token track (an indeterminate ring draws none unless one is passed).
