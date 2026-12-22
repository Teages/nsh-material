Progress indicators come in four forms: the linear bar and the ring, each flat or
wavy. A value makes the form determinate and draws only that share of the track;
without one the form runs its indeterminate animation. The wavy forms treat a
missing or non-finite value (`NaN`, `±Infinity`) as indeterminate, and hand off
smoothly between the loop and the determinate shape on the same canvas. They
also take the wave's amplitude and wavelength, and the ring derives its wave
count from the wavelength unless it is given one.

The determinate linear bar draws a 4dp stop dot at the track's end. Keep it when
the track's contrast against the surface is below 3:1 — the dot is what marks where
the progress ends.

Embedded in another component, pass the same colour as that component's label or
icon and remove the track: accessibility guidance is explicit that an embedded
indicator should not draw one. The flat linear bar takes `trackColor={null}` for
that; the other forms keep their token track.
