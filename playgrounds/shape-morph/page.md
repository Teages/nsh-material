Shape morph animates a component between two shapes to mark a state change or
an action in progress. The two shapes must belong to the same vertex grid for a
straight radius interpolation to be safe: if every shape of the morph places a
vertex at the same angles, the intermediate frames can bend edges but never
self-intersect. The library samples every construction on one 72-ray grid for
exactly that reason, so a morph here is a per-vertex radius lerp at the chosen
progress.

The seven shapes of the loading indicator cycle are the reference: the
indeterminate indicator animates through them with the same math, and the
**Progress** example freezes one frame of that cycle at five steps. Progress
outside 0..1 extrapolates, which is how a spring's overshoot rides past the
target shape.
