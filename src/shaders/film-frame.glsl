/** Number of the film frame. Noise seeded with it turns the steps of a ray march into grain. */
float filmFrame(float time) {
  return floor(time * FRAMES_PER_SECOND);
}
